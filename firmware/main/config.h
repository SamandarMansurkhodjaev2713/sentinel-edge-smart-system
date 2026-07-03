#ifndef SENTINEL_CONFIG_H
#define SENTINEL_CONFIG_H

#include <Arduino.h>

// ---- Pins (see docs/03-hardware-design.md)
static constexpr uint8_t PIN_LIGHT_ADC = A0;
static constexpr uint8_t PIN_SOUND_ADC = A1;
static constexpr uint8_t PIN_TEMP_ADC = A2;
static constexpr uint8_t PIN_BTN_RECAL = 2;
static constexpr uint8_t PIN_BTN_MODE = 3;
static constexpr uint8_t PIN_RELAY = 4;
static constexpr uint8_t PIN_BUZZER = 5;
static constexpr uint8_t PIN_LED_NORMAL = 8;
static constexpr uint8_t PIN_LED_ATTN = 9;
static constexpr uint8_t PIN_LED_ALARM = 10;

static constexpr uint32_t SERIAL_BAUD = 115200U;

static constexpr uint32_t SAMPLE_PERIOD_MS = 40U;
static constexpr uint32_t TEL_PERIOD_MS = 100U;

static constexpr uint8_t PROTO_VERSION = 1U;

// Rolling average depth (must be power of two)
static constexpr uint8_t ROLL_SHIFT = 3U;
static constexpr uint16_t ROLL_SIZE = (1U << ROLL_SHIFT);
static constexpr uint16_t ROLL_MASK = static_cast<uint16_t>(ROLL_SIZE - 1U);

// Temperature mapping to unified 0..1023 anomaly space (tenths of °C nominal)
static constexpr int16_t TEMP_MAP_MIN_X10 = 150;
static constexpr int16_t TEMP_MAP_MAX_X10 = 400;

// Baseline adaptation (EMA): value = prev + (((new-prev)*alpha)>>8)
static constexpr uint8_t BASELINE_ALPHA_Q8 = 6U;
static constexpr uint8_t BASELINE_ALPHA_FAST_Q8 = 48U;

// Calibration
static constexpr uint32_t CALIBRATION_DURATION_MS = 12000U;
static constexpr uint16_t CALIBRATION_WARMUP_SAMPLES = 32U;

// Anomaly scoring (0..1000)
static constexpr uint16_t SCORE_SOFT_ENTER_DEFAULT = 320U;
static constexpr uint16_t SCORE_HARD_ENTER_DEFAULT = 520U;
static constexpr uint16_t SCORE_SOFT_EXIT_DEFAULT = 220U;
// Hysteresis / release scores (pilot defaults)
static constexpr uint16_t SCORE_ANOMALY_RELEASE_DEFAULT = 300U;
static constexpr uint16_t SCORE_RECOVERY_STABLE_DEFAULT = 240U;

static constexpr uint16_t CHANNEL_WEIGHT_LIGHT_DEFAULT = 180U;
static constexpr uint16_t CHANNEL_WEIGHT_SOUND_DEFAULT = 340U;
static constexpr uint16_t CHANNEL_WEIGHT_TEMP_DEFAULT = 260U;

// Dwell (persistence gate)
static constexpr uint16_t ATTENTION_DWELL_ENTER_MS_DEFAULT = 400U;
static constexpr uint16_t ANOMALY_DWELL_HARD_MS_DEFAULT = 900U;
static constexpr uint32_t RECOVERY_DWELL_EXIT_MS_DEFAULT = 1800U;

// Nominal per-channel raw deviation to mark "meaningful" excursion
static constexpr uint16_t SOFT_CHANNEL_RAW_DEFAULT = 70U;
static constexpr uint16_t MULTI_SCORE_BOOST_DEFAULT = 120U;

// Debounce buttons
static constexpr uint32_t BTN_DEBOUNCE_MS = 40U;

// Buzzer pulses (non-blocking)
static constexpr uint32_t BUZZ_TICK_MS_DEFAULT = 160U;

// Relay polarity: 0 = active LOW (common modules), 1 = active HIGH
#ifndef RELAY_ACTIVE_HIGH
#define RELAY_ACTIVE_HIGH 0
#endif

// Operational limits for SET clamps
static constexpr uint16_t SCORE_MAX = 1000U;

#endif
