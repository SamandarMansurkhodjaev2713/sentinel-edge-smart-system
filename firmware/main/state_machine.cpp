#include "state_machine.h"

#include "config.h"
#include "anomaly.h"

static FsmState g_state = FsmState::INIT;
static uint32_t recovery_phase_start_ms;

void state_machine_init() {
  g_state = FsmState::INIT;
  recovery_phase_start_ms = 0U;
}

FsmState state_machine_get() {
  return g_state;
}

static bool attention_enter_ok(const AnomalyPersist& p) {
  return p.dwell_attention_ms_accum >= anomaly_get_attention_dwell();
}

static bool anomaly_enter_ok(const AnomalyPersist& p) {
  return p.dwell_anomaly_ms_accum >= anomaly_get_anomaly_dwell();
}

FsmState state_machine_tick(uint32_t now_ms, OpsMode ops, const ScoreBreakdown& sc,
                            AnomalyPersist& persist, bool calibration_complete,
                            bool recalibration_request, bool* clear_request) {
  if (clear_request) {
    *clear_request = false;
  }

  if (recalibration_request) {
    g_state = FsmState::CALIBRATION;
    recovery_phase_start_ms = 0U;
    persist.dwell_attention_ms_accum = 0U;
    persist.dwell_anomaly_ms_accum = 0U;
    persist.dwell_recovery_ms_accum = 0U;
    if (clear_request) {
      *clear_request = true;
    }
    return g_state;
  }

  if (g_state == FsmState::INIT) {
    g_state = FsmState::CALIBRATION;
    recovery_phase_start_ms = 0U;
    return g_state;
  }

  if (g_state == FsmState::CALIBRATION) {
    if (calibration_complete) {
      g_state = FsmState::NORMAL;
      persist.dwell_recovery_ms_accum = 0U;
    }
    return g_state;
  }

  if (ops == OpsMode::STOPPED) {
    if (g_state == FsmState::ANOMALY || g_state == FsmState::ATTENTION) {
      g_state = FsmState::NORMAL;
    }
    persist.dwell_attention_ms_accum = 0U;
    persist.dwell_anomaly_ms_accum = 0U;
    persist.dwell_recovery_ms_accum = 0U;
    return g_state;
  }

  switch (g_state) {
    case FsmState::NORMAL: {
      const uint16_t soft_in = anomaly_get_soft_enter();
      const uint16_t hard_in = anomaly_get_hard_enter();

      if (sc.score >= hard_in && anomaly_enter_ok(persist)) {
        g_state = FsmState::ANOMALY;
        recovery_phase_start_ms = now_ms;
      } else if (sc.score >= soft_in && attention_enter_ok(persist)) {
        g_state = FsmState::ATTENTION;
        recovery_phase_start_ms = now_ms;
      }
      break;
    }

    case FsmState::ATTENTION: {
      const uint16_t hard_in = anomaly_get_hard_enter();
      const uint16_t soft_out = anomaly_get_soft_exit();
      if (sc.score >= hard_in && anomaly_enter_ok(persist)) {
        g_state = FsmState::ANOMALY;
        recovery_phase_start_ms = now_ms;
      } else if (sc.score <= soft_out) {
        g_state = FsmState::NORMAL;
        persist.dwell_attention_ms_accum = 0U;
      }
      break;
    }

    case FsmState::ANOMALY: {
      const uint16_t release = SCORE_ANOMALY_RELEASE_DEFAULT;
      if (sc.score <= release) {
        g_state = FsmState::RECOVERY;
        recovery_phase_start_ms = now_ms;
        persist.dwell_recovery_ms_accum = 0U;
      }
      break;
    }

    case FsmState::RECOVERY: {
      uint32_t dwell = now_ms - recovery_phase_start_ms;
      const uint32_t cap = RECOVERY_DWELL_EXIT_MS_DEFAULT;
      if (dwell > cap) {
        dwell = cap;
      }
      persist.dwell_recovery_ms_accum = static_cast<uint16_t>(dwell & 0xFFFFU);
      const uint16_t stable = SCORE_RECOVERY_STABLE_DEFAULT;
      if (sc.score <= stable && (now_ms - recovery_phase_start_ms) >= RECOVERY_DWELL_EXIT_MS_DEFAULT) {
        g_state = FsmState::NORMAL;
        persist.dwell_attention_ms_accum = 0U;
        persist.dwell_anomaly_ms_accum = 0U;
        persist.dwell_recovery_ms_accum = 0U;
      }
      break;
    }

    default:
      break;
  }

  return g_state;
}
