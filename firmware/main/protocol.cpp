#include "protocol.h"

#include <Arduino.h>
#include <string.h>

#include "anomaly.h"
#include "config.h"

static uint16_t g_seq = 1U;

static uint8_t xor_line_checksum(const uint8_t* data, uint16_t length) {
  uint8_t x = 0U;
  for (uint16_t i = 0; i < length; ++i) {
    x = static_cast<uint8_t>(x ^ data[i]);
  }
  return x;
}

static void write_line_checked(const char* payload_without_cs_field) {
  const uint16_t payload_len = static_cast<uint16_t>(strlen(payload_without_cs_field));
  const uint8_t cs = xor_line_checksum(reinterpret_cast<const uint8_t*>(payload_without_cs_field), payload_len);

  Serial.print(payload_without_cs_field);
  Serial.write(',');
  Serial.print(cs, DEC);
  Serial.write('\n');
}

static char tel_buf[200];

void protocol_init() {
  g_seq = 1U;
  Serial.begin(static_cast<long>(SERIAL_BAUD));
}

void protocol_emit_tel(const TelDatum& t) {
  const unsigned int seq = static_cast<unsigned int>(g_seq++);
  const int written =
      snprintf(tel_buf, sizeof(tel_buf),
               "TEL,%u,%u,%lu,%u,%u,%u,%u,%u,%u,%u,%u,%u,%d,%d,%d,%u,%u,%u,%u", PROTO_VERSION, seq,
               static_cast<unsigned long>(t.tick), t.raw_l, t.raw_s, t.raw_t, t.filt_l, t.filt_s, t.filt_t, t.base_l,
               t.base_s, t.base_t, static_cast<int>(t.dev_l), static_cast<int>(t.dev_s), static_cast<int>(t.dev_t),
               static_cast<unsigned int>(t.score), static_cast<unsigned int>(t.fsm), static_cast<unsigned int>(t.ops),
               static_cast<unsigned int>(t.dominant));
  if (written <= 0 || static_cast<size_t>(written) >= sizeof(tel_buf)) {
    return;
  }
  write_line_checked(tel_buf);
}

void protocol_emit_evt(uint32_t tick_ms, uint8_t fsm_kind, uint8_t severity, uint8_t contrib_mask,
                       uint16_t score, uint8_t action_bits, uint8_t dominant_channel, int16_t contrib_l,
                       int16_t contrib_s, int16_t contrib_t) {
  char buf[175];
  const unsigned int seq = static_cast<unsigned int>(g_seq++);
  const int written = snprintf(buf, sizeof(buf),
                               "EVT,%u,%u,%lu,%u,%u,%u,%u,%u,%u,%d,%d,%d", PROTO_VERSION, seq,
                               static_cast<unsigned long>(tick_ms), fsm_kind, severity, contrib_mask,
                               static_cast<unsigned int>(score), action_bits,
                               static_cast<unsigned int>(dominant_channel), static_cast<int>(contrib_l),
                               static_cast<int>(contrib_s), static_cast<int>(contrib_t));
  if (written <= 0 || static_cast<size_t>(written) >= sizeof(buf)) {
    return;
  }
  write_line_checked(buf);
}

static char rx_buf[180];
static uint8_t rx_len;

static bool latch_recal;
static bool latch_start;
static bool latch_stop;

bool protocol_take_recalibrate() {
  const bool x = latch_recal;
  latch_recal = false;
  return x;
}

bool protocol_take_start() {
  const bool x = latch_start;
  latch_start = false;
  return x;
}

bool protocol_take_stop() {
  const bool x = latch_stop;
  latch_stop = false;
  return x;
}

static int parse_uint16_token(const char* s, uint16_t* out) {
  uint32_t acc = 0U;
  if (!s || !(*s)) {
    return -1;
  }
  while (*s) {
    const char c = *s++;
    if (c < '0' || c > '9') {
      return -1;
    }
    acc = acc * 10U + static_cast<uint32_t>(c - '0');
    if (acc > 65535UL) {
      return -1;
    }
  }
  if (out) {
    *out = static_cast<uint16_t>(acc);
  }
  return 0;
}

static void strip_trailing_spaces(char* line) {
  size_t len = strlen(line);
  while (len > 0 && (line[len - 1] == ' ' || line[len - 1] == '\t')) {
    line[--len] = '\0';
  }
}

static void handle_command_payload(char* p) {
  while (*p == ' ' || *p == '\t') {
    ++p;
  }

  if (strncmp(p, "CMD,", 4) == 0) {
    p += 4;
  }

  if (strncmp(p, "RECAL", 5) == 0) {
    latch_recal = true;
    return;
  }
  if (strncmp(p, "START", 5) == 0) {
    latch_start = true;
    return;
  }
  if (strncmp(p, "STOP", 4) == 0) {
    latch_stop = true;
    return;
  }

  if (strncmp(p, "SET,", 4) != 0) {
    return;
  }

  p += 4;
  char* comma = strchr(p, ',');
  if (!comma) {
    return;
  }
  *comma++ = '\0';
  uint16_t key_u = 0U;
  uint16_t val_u = 0U;
  if (parse_uint16_token(p, &key_u) != 0 || parse_uint16_token(comma, &val_u) != 0) {
    return;
  }
  const uint8_t key = static_cast<uint8_t>(key_u);
  const uint16_t val = val_u;

  switch (key) {
    case 1U:
      anomaly_set_weight_light(val);
      return;
    case 2U:
      anomaly_set_weight_sound(val);
      return;
    case 3U:
      anomaly_set_weight_temp(val);
      return;
    case 4U:
      anomaly_set_thresholds(val, anomaly_get_hard_enter(), anomaly_get_soft_exit());
      return;
    case 5U:
      anomaly_set_thresholds(anomaly_get_soft_enter(), val, anomaly_get_soft_exit());
      return;
    case 6U:
      anomaly_set_thresholds(anomaly_get_soft_enter(), anomaly_get_hard_enter(), val);
      return;
    case 7U:
      anomaly_set_dwell(val, anomaly_get_anomaly_dwell());
      return;
    case 8U:
      anomaly_set_dwell(anomaly_get_attention_dwell(), val);
      return;
    default:
      return;
  }
}

void protocol_poll() {
  while (Serial.available() > 0) {
    const int incoming = Serial.read();
    if (incoming < 0) {
      break;
    }
    const char ch = static_cast<char>(incoming);
    if (ch == '\r') {
      continue;
    }
    if (ch == '\n') {
      rx_buf[rx_len] = '\0';
      if (rx_len > 0U) {
        strip_trailing_spaces(reinterpret_cast<char*>(rx_buf));
        handle_command_payload(reinterpret_cast<char*>(rx_buf));
      }
      rx_len = 0U;
    } else if (rx_len < (sizeof(rx_buf) - 1U)) {
      rx_buf[rx_len++] = ch;
    } else {
      rx_len = 0U;
    }
  }
}
