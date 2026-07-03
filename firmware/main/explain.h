#ifndef SENTINEL_EXPLAIN_H
#define SENTINEL_EXPLAIN_H

#include <stdint.h>

#include "anomaly.h"
#include "state_machine.h"

void explain_notify_fsm_transition(FsmState prev, FsmState now, uint32_t tick_ms, const ScoreBreakdown& bd);

#endif
