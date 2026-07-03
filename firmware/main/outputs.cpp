#include "outputs.h"

#include <Arduino.h>

#include "config.h"

static OutputCommand last_cmd;
static bool buzzer_high;
static uint32_t buzzer_last_toggle_ms;

static void write_relay(bool energized) {
#if RELAY_ACTIVE_HIGH
  digitalWrite(PIN_RELAY, energized ? HIGH : LOW);
#else
  digitalWrite(PIN_RELAY, energized ? LOW : HIGH);
#endif
}

void outputs_init() {
  pinMode(PIN_RELAY, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_NORMAL, OUTPUT);
  pinMode(PIN_LED_ATTN, OUTPUT);
  pinMode(PIN_LED_ALARM, OUTPUT);
  write_relay(false);
  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_LED_NORMAL, LOW);
  digitalWrite(PIN_LED_ATTN, LOW);
  digitalWrite(PIN_LED_ALARM, LOW);
  buzzer_high = false;
  buzzer_last_toggle_ms = 0U;
  last_cmd = OutputCommand{false, false, false, false, false};
}

void outputs_apply(const OutputCommand& cmd, uint32_t now_ms) {
  last_cmd = cmd;
  digitalWrite(PIN_LED_NORMAL, cmd.led_normal ? HIGH : LOW);
  digitalWrite(PIN_LED_ATTN, cmd.led_attn ? HIGH : LOW);
  digitalWrite(PIN_LED_ALARM, cmd.led_alarm ? HIGH : LOW);
  write_relay(cmd.relay_enable);
  if (!cmd.buzzer_enable) {
    digitalWrite(PIN_BUZZER, LOW);
    buzzer_high = false;
    buzzer_last_toggle_ms = now_ms;
  }
}

void outputs_periodic(uint32_t now_ms) {
  if (!last_cmd.buzzer_enable) {
    return;
  }
  if ((now_ms - buzzer_last_toggle_ms) >= BUZZ_TICK_MS_DEFAULT) {
    buzzer_last_toggle_ms = now_ms;
    buzzer_high = !buzzer_high;
    digitalWrite(PIN_BUZZER, buzzer_high ? HIGH : LOW);
  }
}
