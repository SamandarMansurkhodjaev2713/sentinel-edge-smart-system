#ifndef SENTINEL_ANOMALY_H
#define SENTINEL_ANOMALY_H

#include <stdint.h>
#include <stdbool.h>
#include "baseline.h"
#include "signal_processing.h"

struct AnomalyPersist {
  uint16_t dwell_attention_ms_accum;
  uint16_t dwell_anomaly_ms_accum;
  uint16_t dwell_recovery_ms_accum;
};

struct ScoreBreakdown {
  uint16_t score;
  uint8_t contrib_mask;
  uint8_t multi_coincident;
  uint8_t dominant_channel_id;
  uint16_t contrib_light;
  uint16_t contrib_sound;
  uint16_t contrib_temp;
};

void anomaly_init();
ScoreBreakdown anomaly_evaluate(uint32_t now_ms, uint32_t sample_dt_ms,
                                const FilteredSignals& f, const Baselines& b,
                                AnomalyPersist& persist);

uint16_t anomaly_get_soft_enter();
uint16_t anomaly_get_soft_exit();
uint16_t anomaly_get_hard_enter();
uint16_t anomaly_get_attention_dwell();
uint16_t anomaly_get_anomaly_dwell();

void anomaly_set_weights(uint16_t wl, uint16_t ws, uint16_t wt);
void anomaly_set_thresholds(uint16_t soft_in, uint16_t hard_in, uint16_t soft_out);
void anomaly_set_dwell(uint16_t attn_ms, uint16_t anom_ms);

void anomaly_set_weight_light(uint16_t w);
void anomaly_set_weight_sound(uint16_t w);
void anomaly_set_weight_temp(uint16_t w);

#endif
