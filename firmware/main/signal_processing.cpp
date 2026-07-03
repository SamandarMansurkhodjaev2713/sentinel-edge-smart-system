#include "signal_processing.h"

#include <string.h>

#include "config.h"

static uint16_t ring_light[ROLL_SIZE];
static uint16_t ring_sound[ROLL_SIZE];
static uint16_t ring_temp[ROLL_SIZE];
static uint16_t idx;
static uint32_t accum_light;
static uint32_t accum_sound;
static uint32_t accum_temp;
static uint16_t lg[3];
static uint16_t sg[3];
static uint16_t tg[3];
static uint8_t med_pos;

static uint16_t median3(uint16_t a, uint16_t b, uint16_t c) {
  if (a > b) {
    const uint16_t t = a;
    a = b;
    b = t;
  }
  if (b > c) {
    const uint16_t t = b;
    b = c;
    c = t;
  }
  if (a > b) {
    const uint16_t t = a;
    a = b;
    b = t;
  }
  return b;
}

void signal_processing_init() {
  memset(ring_light, 0, sizeof(ring_light));
  memset(ring_sound, 0, sizeof(ring_sound));
  memset(ring_temp, 0, sizeof(ring_temp));
  idx = 0U;
  accum_light = accum_sound = accum_temp = 0UL;
  memset(lg, 0, sizeof(lg));
  memset(sg, 0, sizeof(sg));
  memset(tg, 0, sizeof(tg));
  med_pos = 0U;
}

void signal_processing_push(const SensorSnapshot& in, FilteredSignals& out) {
  lg[med_pos % 3U] = in.raw_light;
  sg[med_pos % 3U] = in.raw_sound;
  tg[med_pos % 3U] = in.temp_norm;
  med_pos = static_cast<uint8_t>((med_pos + 1U) % 3U);

  const uint16_t ml = median3(lg[0], lg[1], lg[2]);
  const uint16_t ms = median3(sg[0], sg[1], sg[2]);
  const uint16_t mt = median3(tg[0], tg[1], tg[2]);

  const uint16_t pos = idx & static_cast<uint16_t>(ROLL_MASK);

  accum_light -= ring_light[pos];
  accum_sound -= ring_sound[pos];
  accum_temp -= ring_temp[pos];

  ring_light[pos] = ml;
  ring_sound[pos] = ms;
  ring_temp[pos] = mt;

  accum_light += ml;
  accum_sound += ms;
  accum_temp += mt;

  idx = static_cast<uint16_t>(idx + 1U);

  out.light = static_cast<uint16_t>(accum_light >> ROLL_SHIFT);
  out.sound = static_cast<uint16_t>(accum_sound >> ROLL_SHIFT);
  out.temp = static_cast<uint16_t>(accum_temp >> ROLL_SHIFT);
}
