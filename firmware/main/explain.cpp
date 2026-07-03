#include "explain.h"

#include "protocol.h"

void explain_notify_fsm_transition(FsmState prev, FsmState next, uint32_t tick_ms, const ScoreBreakdown& bd) {
  (void)prev;
  const uint8_t kind = static_cast<uint8_t>(next);
  uint8_t severity = 0U;
  if (next == FsmState::ANOMALY) {
    severity = 3U;
  } else if (next == FsmState::ATTENTION) {
    severity = 2U;
  } else if (next == FsmState::RECOVERY || next == FsmState::CALIBRATION) {
    severity = 1U;
  }

  uint8_t action_bits = 0U;
  if (next == FsmState::ANOMALY) {
    action_bits |= 3U;
  }

  protocol_emit_evt(tick_ms, kind, severity, bd.contrib_mask, bd.score, action_bits,
                    bd.dominant_channel_id,
                    static_cast<int16_t>(bd.contrib_light),
                    static_cast<int16_t>(bd.contrib_sound),
                    static_cast<int16_t>(bd.contrib_temp));
}
