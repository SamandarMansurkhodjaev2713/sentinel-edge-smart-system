#ifndef SENTINEL_SENSORS_H
#define SENTINEL_SENSORS_H

#include <stdint.h>
#include "config.h"

struct SensorSnapshot {
  uint16_t raw_light;
  uint16_t raw_sound;
  uint16_t raw_temp_adc;
  uint16_t temp_norm;
};

void sensors_init();
void sensors_sample(SensorSnapshot& out);

#endif
