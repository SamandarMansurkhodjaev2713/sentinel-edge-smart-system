#ifndef SENTINEL_STATE_MACHINE_H
#define SENTINEL_STATE_MACHINE_H

#include <stdint.h>
#include <stdbool.h>
#include "anomaly.h"

enum class FsmState : uint8_t {
  INIT = 0,
  CALIBRATION = 1,
  NORMAL = 2,
  ATTENTION = 3,
  ANOMALY = 4,
  RECOVERY = 5
};

enum class OpsMode : uint8_t {
  RUN = 0,
  STOPPED = 1
};

void state_machine_init();

// `calibration_complete` is produced by main timing (CALIBRATION_DURATION_MS Gate + baseline warm-up).
// `recalibration_request` is latched from button / serial; cleared via `clear_recal` callback.
FsmState state_machine_tick(uint32_t now_ms, OpsMode ops, const ScoreBreakdown& sc,
                            AnomalyPersist& persist, bool calibration_complete,
                            bool recalibration_request, bool* clear_request);

FsmState state_machine_get();

#endif
