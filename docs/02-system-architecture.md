# Sentinel Edge — System Architecture (Phase 2)

## 1. Architectural layers

### EmbeddedCore (Arduino UNO)

```
SensorLayer → SignalConditioning → BaselineModel(EMA+Rolling)
                    ↘ AnomalyScoring → DecisionEngine → Outputs + ExplainEmitter
FiniteStateMachine (FSM) governs DecisionEngine gates and calibration policy
ProtocolLayer (telemetry + EVT + CMD parser)
```

| Layer | Responsibility |
|-------|----------------|
| **SensorLayer** | Sample ADC on schedule; bounded integer paths; optional simple median-of-3 for spike rejection. |
| **SignalConditioning** | Scaling (temp), optional clamping, short rolling mean for noise. |
| **BaselineModel** | Per-channel baseline EMA; separate “fast drift” watchdog uses slow EMA of abs deviation envelope. |
| **AnomalyScoring** | Per-channel deviation; weighted sum → raw score 0–1000; hysteresis thresholds; persistence/dwell accumulator. |
| **DecisionEngine** | Map score + timers + overrides to actuator policies; escalate/de-escalate with cooldowns. |
| **ExplainEmitter** | Template IDs + integers → EVT payloads (no Arduino `String`). |
| **Outputs** | LED semantics, buzzer pulse scheduler, relay with safe demo policy. |
| **ProtocolLayer** | `TEL` frames at fixed cadence; `EVT` records on transitions; whitelist `CMD` parsing. |

### OperatorConsole (PC, localhost only)

```
SerialBridge(Node) ──► WebSocketServer ──► ReactDashboard
                         │ packets        │ domains + stores + selectors
                         └ logs + metrics  └ Charts + Motion + Diagnostics
```

| Layer | Responsibility |
|-------|----------------|
| **Bridge** | Open COM port, stream raw lines upstream, optionally log to file stdout. |
| **Transport** | WebSocket framing of JSON envelopes `{type:"tel"|"evt"|"diag", payload}` for UI ergonomism. |
| **Domain normalizer** | Parse `TEL`/`EVT`, validate checksum/seq optional; degrade gracefully. |
| **State store** | Live ring buffers for telemetry; capped event ring; diagnostics counters. |

## 2. Control flow — FSM

States (required): **INIT**, **CALIBRATION**, **NORMAL**, **ATTENTION**, **ANOMALY**, **RECOVERY**.

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> CALIBRATION: powerUp_ok
  CALIBRATION --> NORMAL: calibrationComplete
  NORMAL --> ATTENTION: score_above_soft_enter AND dwell_met
  ATTENTION --> NORMAL: score_below_soft_exit AND hysteresis_ok
  ATTENTION --> ANOMALY: score_above_hard OR multi_channel_confirm AND dwell_hard_met
  ANOMALY --> RECOVERY: score_below_recovery_enter OR operator_clear
  RECOVERY --> NORMAL: dwell_recovery_complete
  NORMAL --> CALIBRATION: cmd_recalibrate OR btn_recal
  ATTENTION --> CALIBRATION: cmd_recalibrate
  ANOMALY --> CALIBRATION: cmd_recalibrate
  RECOVERY --> CALIBRATION: cmd_recalibrate
```

**Hysteresis & dwell:**

- Separate **entry** vs **exit** thresholds for soft bands (prevent chatter).
- `ATTENTION`: requires maintained elevation **T_attention_enter** ms; exits after **T_attention_exit**.
- `ANOMALY`: requires **hard** threshold + dwell OR **dual-channel coincidence** window (cheap context).
- `RECOVERY`: muted outputs/time-boxed hysteresis proving return to baseline band.

## 3. Data flow — serial protocol overview (v1 logical)

MCU → Host (high-rate compact):

```
TEL,1,seq,tick,rL,rS,rT,fL,fS,fT,bL,bS,bT,dL,dS,dT,score,fsm,cs
```

MCU → Host (event):

```
EVT,seq,tick,kind,severity,flags,contrib_mask,score,action,text_id,p0,p1,p2,cs
```

Host → MCU (command whitelist):

```
CMD,seq,RECAL\r\n
CMD,seq,START\r\n
CMD,seq,STOP\r\n
CMD,seq,SET,key,u32,cs\r\n   // gated keys incl. ALPHA, SCALE, HYST_SOFT, HYST_HARD, COOLDOWN, ...
```

CRC: **8-bit XOR** over comma-separated payload fields excluding `cs` (documented precisely in Firmware module `protocol`). Optional `seq` for UI stale detection.

> **Dashboard note**: Bridge translates raw lines → WebSocket JSON for developer ergonomism; MCU remains terse.

## 4. Signal contribution model (explainability primitives)

Bitmask `contrib_mask`:

| Bit | Meaning |
|-----|---------|
| 0 | Light deviation meaningful |
| 1 | Sound deviation meaningful |
| 2 | Temp deviation meaningful |
| 3 | Persistence / dwell contributor |
| 4 | Multi-channel coincidence |

`text_id` indexes **ROM template table** rendered on UI (`explain_strings` mirrored in TS constants).

Numeric parameters `(p0,p1,p2)` examples:

- Absolute dominant deviation (ADC units scaled int16).
- dwell_ms aggregated.
- channel id of dominant contributor.

## 5. Policies & guardrails

- **Calibration**: Freeze relay changes; inhibit alarm escalation burst; widen acceptable noise band during collection window.
- **Watchdog timers**: Caps on EVT burst rate (`MIN_EVT_INTERVAL_MS`) to preserve serial/UI health.
- **Operator STOP**: Freeze relay + quiet buzzer; continue telemetry with `STOPPED`/`INIT` analogue.

## 6. Threats consciously not mitigated at pilot tier

| Risk | Acceptance |
|------|------------|
| Host compromise | Offline lab assumption |
| Replay of serial commands | No auth model (whitelist only) |

---

## Self-check ×10

| # | Concern | Result |
|---|---------|--------|
| 1 | UNO compute | Lightweight integer math |
| 2 | RAM usage | Bounded ring indices + static structs |
| 3 | Robustness | FSM explicit; recovery exits |
| 4 | Simplicity | XOR CRC not CRC16 pipeline |
| 5 | Readable spec | Explicit transition bullets |
| 6 | No extra layers | Explain stays template-based |
| 7 | Transport honesty | MCU lines ≠ arbitrary JSON workload |
| 8 | Explainability linkage | bitmask + IDs |
| 9 | Multi-channel context | bitmask coincidence rule |
| 10 | Calibration ordering | Guards against unsafe relay toggles |

**Improvements applied:** XOR CRC lightness, bitmask explainability, coincidence rule, STOP semantics.
