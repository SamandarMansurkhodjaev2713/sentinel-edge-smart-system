import { create } from 'zustand';

import { explainFromEvt, explainFromTelemetry } from '../domain/explain';
import type { EvtFrame, TelFrame } from '../domain/protocol';
import { parseEvtBody, parseTelBody, splitChecksumLine, verifyFramedLine } from '../domain/protocol';

export type UiEvent = {
  id: string;
  ts: number;
  severity: 0 | 1 | 2 | 3;
  title: string;
  detail: string;
};

export type DiagCounters = {
  lines: number;
  checksumFail: number;
  parseFail: number;
};

type SentinelState = {
  connected: boolean;
  lastWsAliveAt?: number;
  lastIngressAt?: number;
  lastTelDeviceTick?: number;
  diag: DiagCounters;
  latest?: TelFrame;
  lastEvt?: EvtFrame;
  history: TelFrame[];
  explainText: string;
  events: UiEvent[];

  setConnected: (c: boolean) => void;
  touchWsAlive: () => void;
  ingestSerialLine: (raw: string) => void;
  clearEvents: () => void;
};

const MAX_HISTORY = 900;
const MAX_EVENTS = 220;

function newId(): string {
  return `${Date.now().toFixed(0)}:${Math.random().toString(16).slice(2)}`;
}

function pushUiEvent(events: UiEvent[], ev: Omit<UiEvent, 'id'>): UiEvent[] {
  const next = [{ ...ev, id: newId() }, ...events];
  return next.length > MAX_EVENTS ? next.slice(0, MAX_EVENTS) : next;
}

function composeExplain(lastEvt?: EvtFrame, latest?: TelFrame): string {
  if (!latest) {
    return [
      'Телеметрия ещё не получена.',
      'Проверьте: USB кабель, прошивку, запущен ли bridge к правильному COM‑порту,',
      'и что WebSocket доступен на ws://127.0.0.1:8787 (см. документацию пилота).',
    ].join(' ');
  }

  const base = explainFromTelemetry(latest);

  if (lastEvt) {
    const delta = Math.abs(lastEvt.tick - latest.tick);
    if (delta < 6000) {
      return `${explainFromEvt(lastEvt)}\n\n${base}`;
    }
    return `${base}\n\n(Последнее событие EVT устарело: расхождение тиков MCU ≈ ${delta} мс, текущий тик ${latest.tick}.)`;
  }

  return base;
}

export const useSentinelStore = create<SentinelState>((set) => ({
  connected: false,
  diag: { lines: 0, checksumFail: 0, parseFail: 0 },
  history: [],
  explainText: composeExplain(undefined, undefined),
  events: [],

  setConnected: (c) => set({ connected: c }),
  touchWsAlive: () => set({ lastWsAliveAt: performance.now() }),

  clearEvents: () => set({ events: [] }),

  ingestSerialLine: (raw) => {
    const line = raw.trim();
    if (!line) return;

    set((prev) => ({ diag: { ...prev.diag, lines: prev.diag.lines + 1 } }));

    const markParseFail = () =>
      set((prev) => ({ diag: { ...prev.diag, parseFail: prev.diag.parseFail + 1 } }));

    if (line.startsWith('HELLO')) {
      const ev: Omit<UiEvent, 'id'> = {
        ts: performance.now(),
        severity: 0,
        title: 'Контроллер: приветствие',
        detail: line,
      };
      set((prev) => ({ events: pushUiEvent(prev.events, ev) }));
      return;
    }

    if (line.startsWith('TEL') || line.startsWith('EVT')) {
      if (!verifyFramedLine(line)) {
        set((prev) => ({ diag: { ...prev.diag, checksumFail: prev.diag.checksumFail + 1 } }));
        markParseFail();
        return;
      }

      const sp = splitChecksumLine(line);
      if (!sp) {
        markParseFail();
        return;
      }

      if (sp.body.startsWith('TEL')) {
        const tel = parseTelBody(sp.body);
        if (!tel) {
          markParseFail();
          return;
        }
        set((prev) => {
          const history = [tel, ...prev.history];
          const trimmed = history.length > MAX_HISTORY ? history.slice(0, MAX_HISTORY) : history;
          return {
            latest: tel,
            lastTelDeviceTick: tel.tick,
            lastIngressAt: performance.now(),
            history: trimmed,
            explainText: composeExplain(prev.lastEvt, tel),
          };
        });
        return;
      }

      if (sp.body.startsWith('EVT')) {
        const evt = parseEvtBody(sp.body);
        if (!evt) {
          markParseFail();
          return;
        }
        const evUi: Omit<UiEvent, 'id'> = {
          ts: performance.now(),
          severity:
            evt.severity === 1 ? 1 : evt.severity === 2 ? 2 : evt.severity >= 3 ? 3 : 0,
          title: `Событие конечного автомата (посл. ${evt.seq})`,
          detail: explainFromEvt(evt),
        };
        set((prev) => ({
          lastEvt: evt,
          lastIngressAt: performance.now(),
          events: pushUiEvent(prev.events, evUi),
          explainText: composeExplain(evt, prev.latest),
        }));
        return;
      }
    }

    markParseFail();
  },
}));
