# Sentinel Edge — Smart Environment System

## Русский

**Sentinel Edge / Умная-система** — это локальная smart environment система: Arduino-style firmware + Node.js bridge + React/Vite dashboard.

**Dashboard demo:** [samandarmansurkhodjaev2713.github.io/sentinel-edge-smart-system](https://samandarmansurkhodjaev2713.github.io/sentinel-edge-smart-system/)

Проект показывает связку embedded и full-stack:

- прошивка на C++/Arduino-style;
- фильтрация сигналов и адаптивная baseline-модель;
- anomaly scoring без “магии” и без облака;
- FSM с понятными состояниями и переходами;
- serial protocol `TEL` / `EVT` / `CMD`;
- Node.js bridge из COM-порта в WebSocket;
- React dashboard с телеметрией, графиками, диагностикой, event log и управлением.

Главная инженерная идея: система не делает фейковые заявления про “AI”, а честно показывает локальную контекстную детекцию нетипичности относительно нормы среды: baseline, dwell, hysteresis, вклад каналов и объяснимые события.

## Локальный запуск

1. Прошить `firmware/main` через Arduino IDE / Arduino CLI.
2. Запустить bridge:

```bash
cd bridge
npm install
npm start -- COM13
```

3. Запустить dashboard:

```bash
cd dashboard
npm install
npm run dev
```

## Почему проект полезен для портфолио

Он показывает, что я могу работать не только с вебом, но и с системами на границе hardware/software: прошивка, протокол, bridge, realtime UI, диагностика, документация, QA и demo deployment.

---

## English

**Sentinel Edge** is a local-only smart environment monitoring prototype built around an Arduino-style embedded core, a Node.js serial bridge and a React/Vite operator dashboard.

The system observes simple analog signals, learns a local baseline, detects sustained context changes, emits explainable telemetry/events and visualizes the device state in a real-time dashboard.

**Dashboard demo:** [samandarmansurkhodjaev2713.github.io/sentinel-edge-smart-system](https://samandarmansurkhodjaev2713.github.io/sentinel-edge-smart-system/)

The public dashboard demo shows the operator UI. Full realtime telemetry still requires the local Arduino firmware and Node.js serial bridge described below.

## Why This Project Exists

This project is designed to show embedded + full-stack engineering in one compact system:

- firmware that respects Arduino UNO constraints;
- deterministic state-machine logic instead of vague “AI magic”;
- explainable anomaly scoring based on local baselines;
- a serial protocol between MCU and host;
- a Node.js bridge from serial to localhost WebSocket;
- a React dashboard for telemetry, diagnostics, controls and event logs;
- product, architecture, hardware, QA and deployment documentation.

## Product Summary

Sentinel Edge is a privacy-preserving, **local-only** prototype of contextual environment intelligence.

It observes:

- ambient light;
- sound envelope;
- temperature.

It produces:

- filtered telemetry;
- adaptive baselines;
- anomaly score;
- FSM state;
- explainable event records;
- operator controls for START, STOP and recalibration.

It does **not** use cloud inference, cameras, networking or heavy ML models. The intelligence is intentionally constrained: baseline-relative detection, dwell, hysteresis and explainable signal contribution.

## Architecture

```mermaid
flowchart LR
  Sensors["Analog sensors\nlight / sound / temp"] --> Firmware["EmbeddedCore\nArduino-style C++"]
  Firmware --> Protocol["Serial TEL / EVT / CMD protocol"]
  Protocol --> Bridge["Node.js Serial Bridge"]
  Bridge --> WS["localhost WebSocket"]
  WS --> Dashboard["React + Vite Operator Dashboard"]
  Dashboard --> Commands["START / STOP / RECAL / SET"]
  Commands --> Bridge
  Bridge --> Protocol
```

### EmbeddedCore

```text
SensorLayer
  -> SignalConditioning
  -> BaselineModel
  -> AnomalyScoring
  -> DecisionEngine
  -> Outputs + ExplainEmitter
  -> ProtocolLayer
```

### OperatorConsole

```text
SerialBridge(Node.js)
  -> WebSocket JSON envelopes
  -> React dashboard
  -> Zustand telemetry store
  -> charts, diagnostics, controls and event log
```

## Repository Structure

```text
docs/
  01-product-requirements.md
  02-system-architecture.md
  03-hardware-design.md
  04-firmware-dashboard-design.md
  06-qa-validation.md
  07-demo-deployment.md

firmware/main/
  main.ino
  config.h
  sensors.*
  signal_processing.*
  baseline.*
  anomaly.*
  state_machine.*
  decision.*
  outputs.*
  explain.*
  protocol.*

bridge/
  package.json
  src/index.js

dashboard/
  package.json
  src/
    components/
    domain/
    state/
    ui/
```

## Stack

| Layer | Technology |
|---|---|
| Firmware | Arduino-style C++ for UNO-class devices |
| Protocol | Compact serial frames: `TEL`, `EVT`, `CMD` |
| Bridge | Node.js, `serialport`, `ws` |
| Dashboard | React 19, Vite, TypeScript, Tailwind CSS, Framer Motion, Zustand, uPlot |
| Documentation | Product requirements, system architecture, hardware design, QA and demo deployment docs |

## Firmware

Open `firmware/main` as an Arduino sketch project.

Default device assumptions:

- Arduino/Genuino Uno;
- analog light sensor on `A0`;
- analog sound envelope on `A1`;
- TMP36/LM35-style temperature sensor on `A2`;
- relay, buzzer and LEDs on configured digital pins;
- USB serial at `115200`.

After flashing, the MCU should emit:

```text
HELLO,SentinelEdge,proto=1
```

## Bridge

```bash
cd bridge
npm install
npm start -- COM13
```

`COM13` is an example Windows serial port. You can also use environment variables:

```bash
SERIAL_PORT=COM13 SERIAL_BAUD=115200 WEB_PORT=8787 npm start
```

The bridge listens on:

```text
ws://127.0.0.1:8787
```

## Dashboard

```bash
cd dashboard
npm install
npm run dev
```

Vite will print the local dashboard URL, usually:

```text
http://127.0.0.1:5173
```

Production build:

```bash
npm run build
npm run preview
```

The dashboard is also deployed to GitHub Pages through GitHub Actions for quick visual review:

```text
https://samandarmansurkhodjaev2713.github.io/sentinel-edge-smart-system/
```

## Documentation

Start here:

- [Product requirements](docs/01-product-requirements.md)
- [System architecture](docs/02-system-architecture.md)
- [Hardware design](docs/03-hardware-design.md)
- [Firmware and dashboard design](docs/04-firmware-dashboard-design.md)
- [QA and validation](docs/06-qa-validation.md)
- [Demo and deployment](docs/07-demo-deployment.md)

## What It Demonstrates

- Embedded thinking under RAM/flash constraints.
- Non-blocking firmware loop with `millis()`.
- Deterministic FSM: `INIT`, `CALIBRATION`, `NORMAL`, `ATTENTION`, `ANOMALY`, `RECOVERY`.
- Baseline-relative anomaly scoring with dwell and hysteresis.
- Local serial protocol design.
- Full-stack bridge/dashboard integration.
- Real-time UI with diagnostics and bounded state.
- Honest product documentation with hardware, QA and safety boundaries.

## Safety Notes

This is a prototype/demo system. Relay use should be limited to safe low-voltage indicator loads unless the hardware is redesigned and enclosed by a qualified person.

The project intentionally avoids cloud inference and camera/vision features. All runtime behavior is local to the MCU and operator workstation.
