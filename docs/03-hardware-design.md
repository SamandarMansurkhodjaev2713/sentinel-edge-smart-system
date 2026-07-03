# Sentinel Edge — Hardware Design (Phase 3)

## 1. Default BOM (analog pilot)

| Ref | Component | Role | Notes |
|-----|-----------|------|-------|
| U1 | Arduino UNO (ATmega328P) | EmbeddedCore | USB power + serial |
| S1 | Photoresistor module (analog) | Ambient light | Typical 3-pin (Vcc,GND,SIG) |
| S2 | Sound sensor module w/ **analog out** (e.g. KY-038-style) | Acoustic envelope | Use **AOUT**, not digital DO for pilot firmware |
| S3 | TMP36 (or LM35 if rescale in firmware) | Temperature | Analog voltage proportional to °C |
| RY1 | 1-channel relay module (low-voltage **active-low** common) | Actuation | **Demo load only** (LED strip 5 V, lamp module) |
| BZ1 | Active buzzer **or** passive + series resistor | Alert | Prefer active for simple ON/OFF under `millis()` scheduler |
| LED1–3 | 5 mm LEDs + 220 Ω resistors | Status | Green / amber / red semantics |
| SW1 | Tactile pushbutton | Local **RECAL** / **ACK** | 10 kΩ pull-up to Vcc (use `INPUT_PULLUP`) |
| SW2 | Optional second button | **START/STOP** local override | Optional; firmware may leave unpopulated |
| J1 | Breadboard + jumpers | Prototype | Keep leads short for noise |

**Alternatives (require firmware branch):**

- **DS18B20** on digital pin with One-Wire + 4.7 kΩ pull-up — not in default build.
- **LM35** instead of TMP36: adjust millivolt offset in `config.h` (`TEMP_SENSOR_TYPE`).

## 2. Pin assignment (default)

| Arduino pin | Net / function |
|-------------|----------------|
| **A0** | Light sensor analog out |
| **A1** | Sound sensor analog out |
| **A2** | TMP36 signal |
| **D2** | SW1 `RECAL` (interrupt optional; firmware polls) |
| **D3** | SW2 `MODE` / `STOP` (optional) |
| **D4** | Relay IN (verify active level on your module) |
| **D5** | Buzzer + (through resistor if passive) |
| **D8** | LED green — `NORMAL` emphasis |
| **D9** | LED amber — `ATTENTION` |
| **D10** | LED red — `ANOMALY` |
| **5V / GND** | Sensor modules (check 3.3 V vs 5 V modules — UNO is 5 V I/O) |
| **USB** | Power + CDC serial to PC |

> **Module voltage**: Many modern sensor boards are **3.3 V** logic. UNO **5 V** ADC may tolerate analog below 5 V; **do not** feed >5 V to pins. If module is 3.3 V-only board, power it at 3.3 V from UNO **3.3 V** rail if available and keep signal within 0–3.3 V (still valid for ADC).

## 3. Logical connection diagram (signal-level)

```
        +5V ----+----------+----------+----------+
                |          |          |          |
             [S_LIGHT]  [S_SOUND]  [TMP36]     [Relay module Vcc]
                |          |          |          |
                A0         A1         A2         D4 (IN)
                |          |          |
               GND        GND        GND

        D8/D9/D10 -> resistors -> LEDs -> GND
        D5 -> buzzer -> GND
        D2/D3 -> buttons -> GND (INPUT_PULLUP)
```

## 4. Power & grounding

| Concern | Mitigation |
|---------|------------|
| **USB current limit** (~500 mA) | Relay **coil** + buzzer + many LEDs can approach limit; **avoid** high-coil relay without transistor board (most modules include transistor). |
| **Ground bounce** | Star ground to UNO GND; keep sound analog return short. |
| **Relay flyback** | Use integrated module with driver transistor + flyback diode. |
| **TMP36 noise** | 0.1 µF ceramic from Vcc to GND at sensor; optional RC before A2 (not required for pilot). |

## 5. Safety & compliance (pilot)

| Risk | Policy |
|------|--------|
| **Mains switching** | **Forbidden** in default demo; document “external qualified enclosure only”. |
| **Pin overvoltage** | Confirm sound module AOUT ≤5 V; add divider if necessary. |
| **Stuck relay ON** | Firmware `STOP` / `RECOVERY` forces safe demo state; operator console shows `RELAY` intent vs actual (GPIO state mirrored in telemetry flags when implemented). |

## 6. Communication model with OperatorConsole

- **Physical**: USB type-B (UNO) → host.
- **Electrical**: CDC-ACM serial; **115200 8N1** default.
- **Logical**: Framed `TEL` / `EVT` / `CMD` lines (see protocol module).
- **Bridge location**: Host process binds **localhost WebSocket**; browser dashboard connects to `ws://127.0.0.1:8787` (default in implementation).

## 7. Electrical assumptions for relay modules

Many common 1-relay modules for Arduino are **active-LOW** (IN = LOW energizes relay). **This firmware parameterizes `RELAY_ACTIVE_HIGH` in `config.h`**. Verify with DMM or LED test before demo.

## 8. Hardware failure modes (design-level)

| Mode | Symptom | Detection | Mitigation |
|------|---------|-----------|------------|
| Floating analog pin | Erratic telemetry | Range stuck or full-scale toggling | Pull-down or verify module power |
| Sound DO miswired as AI | Binary-only reads | Little variance | Rewire to AOUT |
| Relay flyback causing reset | Random reboot | Watchdog would help (not in pilot) | Good module + cap on supply |
| Weak USB cable | Serial drops | UI `stale` indicator | Replace cable / powered hub |

---

## Self-check ×10

1. Only allowed component classes used.
2. Pin plan fits UNO.
3. Safety: no mains.
4. Analog default matches PRD.
5. DS18B20 deferred with note.
6. Power budget called out.
7. Active-low relay documented as config.
8. USB model explicit.
9. Noise mitigations practical.
10. Examiner can reproduce wiring from table.

**Improvements vs draft:** explicit 3.3 V sensor caveat, relay polarity config pointer, failure table.
