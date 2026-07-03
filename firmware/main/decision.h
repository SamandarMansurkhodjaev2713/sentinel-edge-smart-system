#ifndef SENTINEL_DECISION_H
#define SENTINEL_DECISION_H

#include <stdbool.h>

#include "anomaly.h"
#include "state_machine.h"

struct OutputCommand {
  bool led_normal;
  bool led_attn;
  bool led_alarm;
  bool buzzer_enable;
  bool relay_enable;
};

void decision_compute(FsmState st, OpsMode ops, const ScoreBreakdown& sc, OutputCommand* out);

#endif
