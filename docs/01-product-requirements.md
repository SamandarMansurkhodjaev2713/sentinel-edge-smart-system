# Sentinel Edge — Product Requirements (Phase 1)

## 1. Glossary

| Term | Meaning |
|------|---------|
| **EmbeddedCore** | Firmware on Arduino UNO: sensing, filtering, baseline, scoring, FSM, actuators, protocol. |
| **OperatorConsole** | Local PC UI: dashboard + optional serial bridge; no cloud. |
| **Baseline** | Slow-adapting estimate of “normal” per channel (EMA). |
| **Deviation** | Filtered signal minus baseline (signed), optionally scaled. |
| **Anomaly score** | Bounded scalar fuse of deviations, persistence, and context. |
| **Severity** | Discrete level mapped from score + state for explainability/logging. |
| **Telemetry frame** | Periodic compact serial line (`TEL`, …). |
| **Event record** | Rare serial line (`EVT|…`) for transitions and explanations. |
| **Command frame** | Host → MCU line (`CMD,…`) for control/tuning with validation. |

## 2. Product goal

**Sentinel Edge** is a privacy-preserving, **local-only** prototype of contextual environment intelligence:

- Observes ambient light, sound envelope, and temperature via **simple analog sensors**.
- Maintains **adaptive normals** per deployment (calibration + slow tracking).
- Detects **atypical sustained or multi-channel behavior** versus that norm (not a single fixed global threshold).
- Actuates LEDs, buzzer, relay for demonstration and alarm semantics.
- Produces **operator-readable explanations** for state changes and anomaly escalation.
- Uses **OperatorConsole** as primary HMI—**no onboard LCD**.

## 3. Primary personas & stakeholders

| Persona | Needs |
|---------|-------|
| **Lab operator / TA** | Observe telemetry, diagnose false triggers, tune sensitivity, invoke recalibration, see health. |
| **Student demonstrator / presenter** | Simple setup (USB); compelling live charts; coherent story: norm → anomaly → explanation. |
| **Course examiner** | Assess engineering rigor: constraints (UNO RAM/Flash), deterministic FSM, no cloud, truthful claims. |

## 4. Use cases (pilots must satisfy)

| ID | Scenario | Expected behavior |
|----|----------|-------------------|
| UC-01 | Quiet room → **sudden loud sound** sustained | ENTER `ATTENTION` then possibly `ANOMALY`; score spikes; EVT explains dominant sound contribution; actuator pattern per policy. |
| UC-02 | Stable illumination → **step change** held | ENTER `ATTENTION`/`ANOMALY`; light dominates explain flags; transient-only flickers **ignored** (median/EMA + dwell). |
| UC-03 | Short impulse (clap/hand wave) noise | Mostly **NORMAL** recovery; bounded score spike; optionally brief `ATTENTION` without escalation if dwell not met. |
| UC-04 | Mild drift over minutes (sun/clouds) | Baseline tracks slowly (after calibration gate); avoids chronic false anomaly if deviation remains within learned band (with hysteresis). |
| UC-05 | Operator triggers **CALIBRATION** from UI or hardware | ENTER `CALIBRATION`; collects rolling stats; freezes unsafe outputs; emits progress events; exits to `NORMAL` with fresh baseline anchors. |
| UC-06 | Serial disconnect/reconnect while running | Firmware continues safe autonomous operation (no deadlock); UI shows disconnect/stale telemetry; reconnect resumes stream. |

## 5. System boundaries

### In scope (pilot)

- EmbeddedCore on **Arduino UNO** (328P-class limits).
- **USB serial** telemetry + commands to OperatorConsole components on the **same workstation** (localhost only).
- **Analog** photoresistor module, analog sound module envelope, TMP36-/LM35-style analog temperature conversion.
- **Outputs**: LEDs (status/indication), active buzzer (or PWM-friendly), relay module (**low-voltage / demo-safe** loads only), **one or two tactile buttons**.
- Explainability delivered as structured **EVT** messages + synthesized operator text (template catalog + numeric parameters).

### Out of scope (explicit)

| Item | Reason |
|------|--------|
| Camera, vision | Constraint |
| Networking / cloud inference | Constraint |
| RTOS | Constraint |
| Full ML inference / heavyweight models | MCU budget & philosophy |
| Mains-connected loads via relay | Safety & liability beyond pilot |
| On-device alphanumeric LCD as primary UX | Dashboard is primary UI |
| Remote multi-user dashboards | Pilot is single-operator local workstation |
| Calibration of industrial accuracy (±0.1 °C acoustics SLA) | Sensor class is educational |

## 6. Constraints & assumptions

### Platform

- Arduino UNO: ~32 KB Flash, ~2 KB SRAM; **no dynamic allocation**, avoid `String`, **no `delay()`** in control paths.
- **Non-blocking loop** timed with `millis()`.

### Communication

- **OperatorConsole ↔ EmbeddedCore**: USB CDC serial at configurable baud (**115200 default** pilot).
- **No internet** dependency for correctness; NPM install for dev tools permitted during build (offline runtime not mandated for dashboard build).

### Safety

- Relay drives **indicator loads only** unless operator adds external qualified control; BOM doc flags power domain risks.

### Sensor default

- Analog modules on **A0/A1/A2**. DS18B20 path is deferred (optional future branch)—not required for MVP pilot binaries in this repo.

## 7. Acceptance criteria & KPI targets (pilots adjust with lab notes)

Measurable targets for grading & iteration:

| KPI | Pilot target |
|-----|----------------|
| **CALIBRATION** duration (operator-guided “quiet/normal” posture) | ≤ **120 s** end-to-end; produces stable baseline dispersion band within spec defined in Firmware (see anomaly doc). |
| **False anomaly rate** in typical quiet office (**10 min window**, default presets) | ≤ **3** ENTER `ANOMALY` events not corroborated by intentional stimulus (examiner observes). |
| **Explainability completeness** | 100 % of `ANOMALY` ENTER/EXIT emits EVT containing **dominant channel mask**, **score**, **dwell_ms**, **action id**. |
| **UI telemetry latency** (MCU sample → visible chart point) | ≤ **300 ms** median on modern laptop at default 10 Hz TEL rate. |
| **Connection resilience** | UI recovers **≤ 3 s** after replug without refresh (bridge reconnect policy). |

## 8. Non-goals / anti-patterns (product)

- “AI theater” without traceable signals.
- Opaque magic thresholds without relation to baseline or documented multipliers.
- Blocking audio-style `tone()` sequences that stall control loop (use bounded beep scheduler if needed).

## 9. Traceability to later phases

- Architecture: `docs/02-system-architecture.md`
- Hardware: `docs/03-hardware-design.md`
- Software design: `docs/04-firmware-dashboard-design.md`
- Implementation: `firmware/`, `bridge/`, `dashboard/`
- QA: `docs/06-qa-validation.md`
- Demo: `docs/07-demo-deployment.md`

---

## Self-check (10 passes) — Phase 1

1. **UNO realism**: Kept analog defaults; no cloud/camera. OK.
2. **Memory**: PRD defers numeric constants to firmware docs. OK.
3. **Robustness**: UC-06 covers disconnect. OK.
4. **Simplicity**: Out-of-scope table prevents scope creep. OK.
5. **Readability**: Tables + IDs. OK.
6. **No extra features**: DS18B20 explicitly deferred. OK.
7. **Operator story**: Dashboard primary. OK.
8. **Measurable KPIs**: Added numeric pilot targets. OK.
9. **Safety**: Relay disclaimer. OK.
10. **Honesty**: “No absolute threshold-free detection” clarified via baseline-relative policy in later docs. OK.

**Improvements applied:** KPI table, explicit out-of-scope, EVT explainability contract, deferral path for DS18B20.
