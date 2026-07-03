#include "decision.h"

#include "config.h"

void decision_compute(FsmState st, OpsMode ops, const ScoreBreakdown& sc, OutputCommand* out) {
  (void)sc;
  out->led_normal = false;
  out->led_attn = false;
  out->led_alarm = false;
  out->buzzer_enable = false;
  out->relay_enable = false;

  if (ops == OpsMode::STOPPED) {
    return;
  }

  switch (st) {
    case FsmState::INIT:
      out->led_normal = true;
      break;
    case FsmState::CALIBRATION:
      out->led_normal = true;
      break;
    case FsmState::NORMAL:
      out->led_normal = true;
      break;
    case FsmState::ATTENTION:
      out->led_attn = true;
      break;
    case FsmState::ANOMALY:
      out->led_alarm = true;
      out->buzzer_enable = true;
      out->relay_enable = true;
      break;
    case FsmState::RECOVERY:
      out->led_attn = true;
      break;
  }
}
