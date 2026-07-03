#ifndef SENTINEL_BASELINE_H
#define SENTINEL_BASELINE_H

#include <stdint.h>
#include <stdbool.h>
#include "signal_processing.h"

struct Baselines {
  uint16_t light;
  uint16_t sound;
  uint16_t temp;
};

void baseline_init();
void baseline_reset_state();
void baseline_update(const FilteredSignals& filtered, bool use_fast_learning, Baselines* out_base);

#endif
