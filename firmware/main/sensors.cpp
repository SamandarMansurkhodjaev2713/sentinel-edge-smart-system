#include "sensors.h"

#include <Arduino.h>

static int16_t adc_to_temp_x10(uint16_t adc) {
  const uint32_t mv = (static_cast<uint32_t>(adc) * 5000UL) / 1023UL;
  return static_cast<int16_t>(static_cast<int32_t>(mv) - 500);
}

static uint16_t map_temp_norm(int16_t t_x10) {
  int32_t span = static_cast<int32_t>(TEMP_MAP_MAX_X10) - static_cast<int32_t>(TEMP_MAP_MIN_X10);
  if (span <= 0) {
    return 0U;
  }
  int32_t v = static_cast<int32_t>(t_x10) - static_cast<int32_t>(TEMP_MAP_MIN_X10);
  if (v < 0) {
    v = 0;
  }
  if (v > span) {
    v = span;
  }
  return static_cast<uint16_t>((v * 1023L) / span);
}

void sensors_init() {
  pinMode(PIN_LIGHT_ADC, INPUT);
  pinMode(PIN_SOUND_ADC, INPUT);
  pinMode(PIN_TEMP_ADC, INPUT);
}

void sensors_sample(SensorSnapshot& out) {
  out.raw_light = analogRead(PIN_LIGHT_ADC);
  out.raw_sound = analogRead(PIN_SOUND_ADC);
  out.raw_temp_adc = analogRead(PIN_TEMP_ADC);
  const int16_t t_x10 = adc_to_temp_x10(out.raw_temp_adc);
  out.temp_norm = map_temp_norm(t_x10);
}
