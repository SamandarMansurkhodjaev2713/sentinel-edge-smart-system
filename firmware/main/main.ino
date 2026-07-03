#include <Arduino.h>

#include "anomaly.h"
#include "baseline.h"
#include "config.h"
#include "decision.h"
#include "explain.h"
#include "outputs.h"
#include "protocol.h"
#include "sensors.h"
#include "signal_processing.h"
#include "state_machine.h"

static uint32_t g_last_sample_ms;
static uint32_t g_last_tel_ms;
static uint32_t g_cal_enter_ms;
static uint32_t g_last_btn_ms;

static OpsMode g_ops = OpsMode::RUN;
static SensorSnapshot g_raw;
static FilteredSignals g_filt;
static Baselines g_base;
static AnomalyPersist g_persist;
static ScoreBreakdown g_score;

static FsmState g_prev_emit_fsm = FsmState::INIT;
static FsmState g_last_fsm = FsmState::INIT;

static int16_t dev16(uint16_t a, uint16_t b) {
  int32_t d = static_cast<int32_t>(a) - static_cast<int32_t>(b);
  if (d > 1023) {
    d = 1023;
  }
  if (d < -1023) {
    d = -1023;
  }
  return static_cast<int16_t>(d);
}

void setup() {
  g_last_sample_ms = millis() - SAMPLE_PERIOD_MS;
  g_last_tel_ms = millis() - TEL_PERIOD_MS;
  g_cal_enter_ms = 0U;
  g_last_btn_ms = 0U;

  protocol_init();

  sensors_init();
  signal_processing_init();
  baseline_init();
  anomaly_init();
  state_machine_init();
  outputs_init();

  pinMode(PIN_BTN_RECAL, INPUT_PULLUP);
  pinMode(PIN_BTN_MODE, INPUT_PULLUP);

  Serial.print("HELLO,SentinelEdge,proto=");
  Serial.print(PROTO_VERSION);
  Serial.print('\n');
}

void loop() {
  const uint32_t now_ms = millis();
  protocol_poll();

  if (protocol_take_start()) {
    g_ops = OpsMode::RUN;
  }
  if (protocol_take_stop()) {
    g_ops = OpsMode::STOPPED;
  }

  bool recal_req = protocol_take_recalibrate();
  if (digitalRead(PIN_BTN_RECAL) == LOW) {
    if (now_ms - g_last_btn_ms > BTN_DEBOUNCE_MS) {
      g_last_btn_ms = now_ms;
      recal_req = true;
    }
  }

  outputs_periodic(now_ms);

  if ((now_ms - g_last_sample_ms) >= SAMPLE_PERIOD_MS) {
    g_last_sample_ms = now_ms;

    const uint32_t dt_ms = SAMPLE_PERIOD_MS;

    sensors_sample(g_raw);
    signal_processing_push(g_raw, g_filt);

    const FsmState pre_state = state_machine_get();

    if (recal_req && pre_state == FsmState::CALIBRATION) {
      baseline_reset_state();
      g_cal_enter_ms = now_ms;
    }

    const bool calib_done =
        (pre_state == FsmState::CALIBRATION) && ((now_ms - g_cal_enter_ms) >= CALIBRATION_DURATION_MS);

    const bool accel_baseline = (pre_state == FsmState::CALIBRATION) || recal_req;
    baseline_update(g_filt, accel_baseline, &g_base);

    g_score = anomaly_evaluate(now_ms, dt_ms, g_filt, g_base, g_persist);

    bool clear_recal = false;
    const FsmState post_state = state_machine_tick(now_ms, g_ops, g_score, g_persist, calib_done, recal_req, &clear_recal);
    (void)clear_recal;

    g_last_fsm = post_state;

    if (post_state == FsmState::CALIBRATION && pre_state != FsmState::CALIBRATION) {
      baseline_reset_state();
      g_cal_enter_ms = now_ms;
    }

    if (post_state != g_prev_emit_fsm) {
      explain_notify_fsm_transition(g_prev_emit_fsm, post_state, now_ms, g_score);
      g_prev_emit_fsm = post_state;
    }

    OutputCommand cmd{};
    decision_compute(post_state, g_ops, g_score, &cmd);
    outputs_apply(cmd, now_ms);
  }

  if ((now_ms - g_last_tel_ms) >= TEL_PERIOD_MS) {
    g_last_tel_ms = now_ms;

    TelDatum tel{};
    tel.tick = now_ms;
    tel.raw_l = g_raw.raw_light;
    tel.raw_s = g_raw.raw_sound;
    tel.raw_t = g_raw.raw_temp_adc;
    tel.filt_l = g_filt.light;
    tel.filt_s = g_filt.sound;
    tel.filt_t = g_filt.temp;
    tel.base_l = g_base.light;
    tel.base_s = g_base.sound;
    tel.base_t = g_base.temp;
    tel.dev_l = dev16(g_filt.light, g_base.light);
    tel.dev_s = dev16(g_filt.sound, g_base.sound);
    tel.dev_t = dev16(g_filt.temp, g_base.temp);
    tel.score = g_score.score;
    tel.fsm = static_cast<uint8_t>(g_last_fsm);
    tel.ops = (g_ops == OpsMode::RUN) ? 0U : 1U;
    tel.dominant = g_score.dominant_channel_id;

    protocol_emit_tel(tel);
  }
}
