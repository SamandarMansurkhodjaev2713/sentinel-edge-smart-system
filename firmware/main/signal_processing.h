#ifndef SENTINEL_SIGNAL_PROCESSING_H
#define SENTINEL_SIGNAL_PROCESSING_H

#include <stdint.h>
#include "sensors.h"

struct FilteredSignals {
  uint16_t light;
  uint16_t sound;
  uint16_t temp;
};

void signal_processing_init();
void signal_processing_push(const SensorSnapshot& in, FilteredSignals& out);

#endif
