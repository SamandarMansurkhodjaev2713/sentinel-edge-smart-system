#ifndef SENTINEL_PROTOCOL_H
#define SENTINEL_PROTOCOL_H

#include <stdint.h>

struct TelDatum {
  uint32_t tick;
  uint16_t raw_l;
  uint16_t raw_s;
  uint16_t raw_t;
  uint16_t filt_l;
  uint16_t filt_s;
  uint16_t filt_t;
  uint16_t base_l;
  uint16_t base_s;
  uint16_t base_t;
  int16_t dev_l;
  int16_t dev_s;
  int16_t dev_t;
  uint16_t score;
  uint8_t fsm;
  uint8_t ops;
  uint8_t dominant;
};

void protocol_init();
void protocol_emit_tel(const TelDatum& tel);
void protocol_emit_evt(uint32_t tick_ms, uint8_t fsm_kind, uint8_t severity, uint8_t contrib_mask,
                       uint16_t score, uint8_t action_bits, uint8_t dominant_channel,
                       int16_t contrib_l, int16_t contrib_s, int16_t contrib_t);
void protocol_poll();

bool protocol_take_recalibrate();  // consumes latch
bool protocol_take_start();        // consumes latch
bool protocol_take_stop();         // consumes latch

#endif
