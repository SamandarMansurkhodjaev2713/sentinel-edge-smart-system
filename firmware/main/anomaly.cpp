#include "anomaly.h"

#include <stdlib.h>

#include "config.h"

static uint16_t weight_light = CHANNEL_WEIGHT_LIGHT_DEFAULT;
static uint16_t weight_sound = CHANNEL_WEIGHT_SOUND_DEFAULT;
static uint16_t weight_temp = CHANNEL_WEIGHT_TEMP_DEFAULT;
static uint16_t score_soft_enter = SCORE_SOFT_ENTER_DEFAULT;
static uint16_t score_hard_enter = SCORE_HARD_ENTER_DEFAULT;
static uint16_t score_soft_exit = SCORE_SOFT_EXIT_DEFAULT;
static uint16_t dwell_attention_enter_ms = ATTENTION_DWELL_ENTER_MS_DEFAULT;
static uint16_t dwell_anomaly_hard_ms = ANOMALY_DWELL_HARD_MS_DEFAULT;

static uint16_t saturating_abs_diff(uint16_t a, uint16_t b) {
  const int32_t d = static_cast<int32_t>(a) - static_cast<int32_t>(b);
  const int32_t ad = labs(d);
  return static_cast<uint16_t>(ad > 1023 ? 1023 : ad);
}

void anomaly_init() {
  weight_light = CHANNEL_WEIGHT_LIGHT_DEFAULT;
  weight_sound = CHANNEL_WEIGHT_SOUND_DEFAULT;
  weight_temp = CHANNEL_WEIGHT_TEMP_DEFAULT;
  score_soft_enter = SCORE_SOFT_ENTER_DEFAULT;
  score_hard_enter = SCORE_HARD_ENTER_DEFAULT;
  score_soft_exit = SCORE_SOFT_EXIT_DEFAULT;
  dwell_attention_enter_ms = ATTENTION_DWELL_ENTER_MS_DEFAULT;
  dwell_anomaly_hard_ms = ANOMALY_DWELL_HARD_MS_DEFAULT;
}

static uint16_t map_dev_to_partial(uint16_t dev, uint16_t weight) {
  uint32_t u = static_cast<uint32_t>(dev) * static_cast<uint32_t>(weight) / 128U;
  if (u > SCORE_MAX) {
    return SCORE_MAX;
  }
  return static_cast<uint16_t>(u);
}

ScoreBreakdown anomaly_evaluate(uint32_t now_ms, uint32_t sample_dt_ms,
                                const FilteredSignals& f, const Baselines& b,
                                AnomalyPersist& persist) {
  (void)now_ms;
  ScoreBreakdown out{};
  const uint16_t dl = saturating_abs_diff(f.light, b.light);
  const uint16_t ds = saturating_abs_diff(f.sound, b.sound);
  const uint16_t dt = saturating_abs_diff(f.temp, b.temp);

  uint8_t contrib = 0U;
  if (dl >= SOFT_CHANNEL_RAW_DEFAULT) {
    contrib |= 1U;
  }
  if (ds >= SOFT_CHANNEL_RAW_DEFAULT) {
    contrib |= 2U;
  }
  if (dt >= SOFT_CHANNEL_RAW_DEFAULT) {
    contrib |= 4U;
  }

  const uint16_t pl = map_dev_to_partial(dl, weight_light);
  const uint16_t ps = map_dev_to_partial(ds, weight_sound);
  const uint16_t pt = map_dev_to_partial(dt, weight_temp);

  uint32_t sum = static_cast<uint32_t>(pl) + static_cast<uint32_t>(ps) + static_cast<uint32_t>(pt);
  if (sum > SCORE_MAX) {
    sum = SCORE_MAX;
  }
  uint16_t score = static_cast<uint16_t>(sum);

  const uint8_t bits = (contrib & 1U ? 1U : 0U) + (contrib & 2U ? 1U : 0U) + (contrib & 4U ? 1U : 0U);
  uint8_t multi = 0U;
  if (bits >= 2U) {
    multi = 1U;
    const uint32_t boosted = static_cast<uint32_t>(score) + static_cast<uint32_t>(MULTI_SCORE_BOOST_DEFAULT);
    score = boosted > SCORE_MAX ? SCORE_MAX : static_cast<uint16_t>(boosted);
    contrib |= 8U;
  }

  if (score >= score_soft_enter) {
    const uint32_t acc = static_cast<uint32_t>(persist.dwell_attention_ms_accum) + sample_dt_ms;
    persist.dwell_attention_ms_accum = acc > 60000U ? 60000U : static_cast<uint16_t>(acc);
  } else if (score <= score_soft_exit) {
    persist.dwell_attention_ms_accum = 0U;
  }

  if (score >= score_hard_enter) {
    const uint32_t acc2 = static_cast<uint32_t>(persist.dwell_anomaly_ms_accum) + sample_dt_ms;
    persist.dwell_anomaly_ms_accum = acc2 > 60000U ? 60000U : static_cast<uint16_t>(acc2);
  } else {
    persist.dwell_anomaly_ms_accum = 0U;
  }

  out.score = score;
  out.contrib_mask = contrib;
  out.multi_coincident = multi;
  out.contrib_light = pl;
  out.contrib_sound = ps;
  out.contrib_temp = pt;

  if (pl >= ps && pl >= pt) {
    out.dominant_channel_id = 0U;
  } else if (ps >= pl && ps >= pt) {
    out.dominant_channel_id = 1U;
  } else {
    out.dominant_channel_id = 2U;
  }
  return out;
}

uint16_t anomaly_get_soft_enter() {
  return score_soft_enter;
}

uint16_t anomaly_get_soft_exit() {
  return score_soft_exit;
}

uint16_t anomaly_get_hard_enter() {
  return score_hard_enter;
}

uint16_t anomaly_get_attention_dwell() {
  return dwell_attention_enter_ms;
}

uint16_t anomaly_get_anomaly_dwell() {
  return dwell_anomaly_hard_ms;
}

static uint16_t clamp_weight_ui(uint16_t v) {
  return v > 400U ? 400U : v;
}

void anomaly_set_weights(uint16_t wl, uint16_t ws, uint16_t wt) {
  weight_light = clamp_weight_ui(wl);
  weight_sound = clamp_weight_ui(ws);
  weight_temp = clamp_weight_ui(wt);
}

void anomaly_set_weight_light(uint16_t w) {
  weight_light = clamp_weight_ui(w);
}

void anomaly_set_weight_sound(uint16_t w) {
  weight_sound = clamp_weight_ui(w);
}

void anomaly_set_weight_temp(uint16_t w) {
  weight_temp = clamp_weight_ui(w);
}

void anomaly_set_thresholds(uint16_t soft_in, uint16_t hard_in, uint16_t soft_out) {
  score_soft_enter = soft_in > SCORE_MAX ? SCORE_MAX : soft_in;
  score_hard_enter = hard_in > SCORE_MAX ? SCORE_MAX : hard_in;
  score_soft_exit = soft_out > SCORE_MAX ? SCORE_MAX : soft_out;
  if (score_soft_exit >= score_soft_enter) {
    score_soft_exit = score_soft_enter > 40U ? static_cast<uint16_t>(score_soft_enter - 40U) : 0U;
  }
  if (score_hard_enter <= score_soft_enter) {
    score_hard_enter = score_soft_enter < SCORE_MAX - 40U ? static_cast<uint16_t>(score_soft_enter + 40U) : SCORE_MAX;
  }
}

void anomaly_set_dwell(uint16_t attn_ms, uint16_t anom_ms) {
  dwell_attention_enter_ms = attn_ms > 20000U ? 20000U : attn_ms;
  dwell_anomaly_hard_ms = anom_ms > 20000U ? 20000U : anom_ms;
}
