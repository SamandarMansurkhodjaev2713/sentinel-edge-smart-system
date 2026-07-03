# Sentinel Edge — Firmware & Dashboard Design (Phase 4)

## 1. Repository layout (implementation target)

```
docs/
firmware/main/          # Arduino sketch + modules (UNO)
  main.ino
  config.h
  sensors.cpp / .h
  signal_processing.cpp / .h
  baseline.cpp / .h
  anomaly.cpp / .h
  state_machine.cpp / .h
  decision.cpp / .h
  outputs.cpp / .h
  explain.cpp / .h
  protocol.cpp / .h
bridge/
  package.json
  src/index.js          # serial + WebSocket server
dashboard/
  package.json
  vite.config.ts
  tailwind.config.js
  index.html
  src/
    app/...
    domain/...
    state/telemetryStore.ts
    transport/wsClient.ts
    ...
```

Arduino IDE expects sketch folder name to match `.ino` name OR use `arduino-cli` with `main` folder containing `main.ino`. (**Implemented as `firmware/main/main.ino`**.)

## 2. Firmware module interfaces (contract-level)

### 2.1 `config.h`

- Pins, baud, timings (`SAMPLE_PERIOD_MS`, `TEL_PERIOD_MS`, dwell constants).
- EMA **`BASELINE_ALPHA_Q8`** (slow tracking), **`BASELINE_FAST_ALPHA_Q8`** (calibration bootstrap).
- Anomaly **`CHANNEL_WEIGHT_*`**, **`SCORE_SOFT_ENTER`**, **`SCORE_HARD_ENTER`**, hysteresis exits.
- Fixed-point **`ROLLOUT_SIZE`** for rolling average.
- `RELAY_ACTIVE_HIGH` boolean literal.
- `TEMP_MAP_MIN_X10`, `TEMP_MAP_MAX_X10` for normalization of temperature to unified 0..1023 **norm** space used by anomaly engine.

### 2.2 `sensors`

```cpp
void sensors_init();
void sensors_sample(SensorSnapshot& out); // raw ADC / temp-derived norm channel
```

`SensorSnapshot`:

- `uint16_t raw_light, raw_sound, raw_temp_adc` (temp path may store ADC before map).
- `uint16_t temp_norm` mapped for algorithmic channel `T` used in scoring (documented).

### 2.3 `signal_processing`

```cpp
void signal_processing_init();
void signal_processing_push(const SensorSnapshot& in, FilteredSignals& out);
```

- Median-of-3 optional on light/sound; rolling mean window `K` (power of two).
- Output `FilteredSignals { uint16_t L,S,T; }`.

### 2.4 `baseline`

```cpp
void baseline_init();
void baseline_reset_learning();
void baseline_update(const FilteredSignals& in, bool calibrating, Baselines& out);
```

- Per-channel EMA state `uint32_t acc` in Q16 or keep `uint16_t` baseline with fractional update `(x*alpha)>>8`.

### 2.5 `anomaly`

```cpp
void anomaly_init();
ScoreBreakdown anomaly_evaluate(const FilteredSignals& f, const Baselines& b, uint32_t now_ms,
                                AnomalyPersist& persist, ExplainHints& hints);
```

Returns `score` 0–1000, bitmask contributions, dominance channel id.

### 2.6 `state_machine`

```cpp
void fsm_init();
void fsm_step(uint32_t now_ms, uint16_t score, bool force_recal,
              CalibCoordinator& cc, OutputsRequest& rq, ExplainHints& xh);
FsmState fsm_get_state();
```

### 2.7 `decision`

Maps policy: `FsmState`, `OutputsRequest`, guard `operator_stop`.

### 2.8 `outputs`

```cpp
void outputs_init();
void outputs_apply(const OutputsCommand& cmd, uint32_t now_ms);
```

Non-blocking buzzer scheduler (pulse width + period).

### 2.9 `explain`

```cpp
void explain_emit_evt(uint32_t now_ms, const EvtPayload& p);
```

Constructs `EVT` line using **template id** + numeric parameters (no `String`).

### 2.10 `protocol`

```cpp
void protocol_init();
void protocol_emit_tel(uint32_t now_ms, const TelSnapshot& s);
void protocol_poll_commands(uint32_t now_ms, CommandRing& out);
uint8_t protocol_checksum(const char* body, uint16_t len);
```

## 3. Data structures (host side / mirror)

### 3.1 TelSnapshot (MCU → host)

Fields align with `TEL` record: sequence, tick, raw[3], filtered[3], baseline[3], deviation[3], score, fsm, relay, buzzer flags.

### 3.2 EvtPayload kinds

- `STATE_ENTER`, `STATE_EXIT`, `ANOMALY_REASON`, `CALIB_PROGRESS`, `CMD_ACK`, `DIAG`.

## 4. Dashboard information architecture

| Zone | Content |
|------|---------|
| **Top status bar** | Connection (WS + last TEL age), FSM pill, RUN/STOP, uptime, seq gap detector |
| **Main grid** | Numeric tiles: raw / filtered / baseline / deviation per channel; sparkline-ready last value |
| **Charts** | (1) Overlay actual vs baseline L/S/T (2) Anomaly score timeline (3) Event markers overlay |
| **Right rail** | Explainability: human text from `tid` + parameters; contribution bars |
| **Bottom** | Scrollable event log (virtualized if list long) |
| **Controls drawer** | START, STOP, RECAL, Clear log, Relay test (gated) |
| **Settings drawer** | Sliders with clamps: sample/tel period (host-side display only for tel), scoring weights (if exposed), alpha overrides via SET keys |

**Empty / error states:** no COM / no WS / waiting for first TEL / checksum errors.

## 5. Dashboard state management

- **Zustand** store `useTelemetryStore`:

  - `ring: TelemetryPoint[]` capped (e.g. 900).
  - `events: UiEvent[]` capped (e.g. 200).
  - `diagnostics: { parseErrors, lastSeq, lastTick, connected }`.
  - Actions: `pushTel`, `pushEvt`, `reset`, `applySettings`.

- Selectors compute **EMA display** optional client-side for smoothing labels (not required).

## 6. Real-time chart strategy

- Fixed window **90 seconds** at 10 Hz ≈ 900 points — acceptable for uPlot.
- **Decimation** if bridge batches: max 1 point / 100 ms for render path.
- **Animate** only opacity/transform on FSM chip (Framer Motion), not the entire chart.

## 7. Component map (React)

| Component | Responsibility |
|-----------|----------------|
| `AppShell` | Layout, theme tokens |
| `StatusBar` | Connection + FSM + controls |
| `TelemetryTiles` | Numeric grid |
| `TelemetryChart` | uPlot multi-series |
| `ScoreChart` | uPlot score line |
| `EventLog` | list + severity color |
| `ExplainPanel` | template lookup |
| `SettingsPanel` | form controls mapping to `CMD` |
| `DiagnosticsPanel` | stale + parse errors |

## 8. SET command keys (firmware guarded)

| Key | Meaning |
|-----|---------|
| `W_LIGHT` | uint16 weight 0–255 scaled |
| `W_SOUND` | idem |
| `W_TEMP` | idem |
| `SC_SOFT` | soft enter score |
| `SC_HARD` | hard enter score |
| `HYST` | hysteresis band on score units |
| `DWELL_A` | attention dwell ms |
| `DWELL_H` | anomaly hard dwell ms |
| `ALPHA` | baseline alpha Q8 |

All **clamped** on device.

## 9. Memory budget sketch (MCU)

| Region | Estimate |
|--------|----------|
| Global baselines + filters | < 200 bytes |
| Rolling buffers | `3 * ROLLOUT * 2` bytes |
| Serial TX buffer | default 64–128; keep lines < 120 chars |
| Stack | shallow call depth; no recursion |

## 10. Timing

- `loop()` drives: `now = millis();` if `now - last_sample >= SAMPLE_PERIOD` sample pipeline; if `now - last_tel >= TEL_PERIOD` transmit; `outputs.periodic`; `protocol_poll_commands`.

---

## Self-check ×10

1. Modules map 1:1 to plan.
2. No `_display` creep.
3. Protocol XOR documented in code.
4. Dashboard store bounded.
5. Chart decimation acknowledged.
6. SET clamps described.
7. Explain uses template IDs.
8. Temperature normalization explicit.
9. Buzzer non-blocking sketch in outputs.
10. Folder naming workable with `arduino-cli`.

**Improvements applied:** SET key table, chart window sizing, bounded stores, sketch folder clarification.
