#include "baseline.h"

#include "config.h"

static Baselines baseline_state;
static bool has_state;

static void ema_inplace(uint16_t* acc, uint16_t sample, uint8_t alpha_q8) {
  const int32_t prev = static_cast<int32_t>(*acc);
  const int32_t s = static_cast<int32_t>(sample);
  const int32_t delta = s - prev;
  int32_t next = prev + (delta * static_cast<int32_t>(alpha_q8)) / 256;
  if (next < 0) {
    next = 0;
  }
  if (next > 1023) {
    next = 1023;
  }
  *acc = static_cast<uint16_t>(next);
}

void baseline_init() {
  baseline_state.light = baseline_state.sound = baseline_state.temp = 0U;
  has_state = false;
}

void baseline_reset_state() {
  baseline_state.light = baseline_state.sound = baseline_state.temp = 0U;
  has_state = false;
}

void baseline_update(const FilteredSignals& filtered, bool use_fast_learning, Baselines* out_base) {
  if (!has_state) {
    baseline_state.light = filtered.light;
    baseline_state.sound = filtered.sound;
    baseline_state.temp = filtered.temp;
    has_state = true;
  } else {
    const uint8_t alpha = use_fast_learning ? BASELINE_ALPHA_FAST_Q8 : BASELINE_ALPHA_Q8;
    ema_inplace(&baseline_state.light, filtered.light, alpha);
    ema_inplace(&baseline_state.sound, filtered.sound, alpha);
    ema_inplace(&baseline_state.temp, filtered.temp, alpha);
  }

  out_base->light = baseline_state.light;
  out_base->sound = baseline_state.sound;
  out_base->temp = baseline_state.temp;
}
