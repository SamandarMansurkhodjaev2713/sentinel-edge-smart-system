import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

import { ControlsPanel } from './components/ControlsPanel';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { EdgeConsole } from './components/EdgeConsole';
import { EventLog } from './components/EventLog';
import { ExplainPanel } from './components/ExplainPanel';
import { LiveCharts } from './components/LiveCharts';
import { StatusBar } from './components/StatusBar';
import { TelemetryGrid } from './components/TelemetryGrid';
import { useSentinelStore } from './state/store';
import { riseFade, staggerRoot } from './ui/motionPresets';

const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://127.0.0.1:8787';

export default function App() {
  const wsRef = useRef<WebSocket | null>(null);

  const connected = useSentinelStore((s) => s.connected);
  const latest = useSentinelStore((s) => s.latest);
  const explainText = useSentinelStore((s) => s.explainText);
  const events = useSentinelStore((s) => s.events);
  const history = useSentinelStore((s) => s.history);
  const diag = useSentinelStore((s) => s.diag);
  const lastIngressAt = useSentinelStore((s) => s.lastIngressAt);
  const clearEvents = useSentinelStore((s) => s.clearEvents);
  const ingestSerialLine = useSentinelStore((s) => s.ingestSerialLine);
  const setConnected = useSentinelStore((s) => s.setConnected);
  const touchWsAlive = useSentinelStore((s) => s.touchWsAlive);

  const [monoClock, setMonoClock] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setMonoClock(performance.now()), 400);
    return () => window.clearInterval(id);
  }, []);

  const staleMs =
    lastIngressAt === undefined ? undefined : Math.max(0, monoClock - lastIngressAt);

  useEffect(() => {
    let stopped = false;
    let retryTimer: number | undefined;

    const connect = () => {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
        if (!stopped) {
          retryTimer = window.setTimeout(connect, 800);
        }
      };

      ws.onerror = () => {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      };

      ws.onmessage = (ev) => {
        touchWsAlive();
        try {
          const msg = JSON.parse(String(ev.data)) as { type?: string; payload?: { raw?: string } };
          if (msg.type === 'serial/line' && typeof msg.payload?.raw === 'string') {
            ingestSerialLine(msg.payload.raw);
          }
        } catch {
          /* ignore */
        }
      };
    };

    connect();

    return () => {
      stopped = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      try {
        wsRef.current?.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
    };
  }, [ingestSerialLine, setConnected, touchWsAlive]);

  const sendLine = (text: string) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'tx/raw', payload: { text } }));
  };

  return (
    <div className="relative min-h-full bg-black pb-16 text-ui-text">
      <div aria-hidden className="neo-surface fixed inset-0 -z-10 min-h-full" />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_60%_40%_at_50%_120%,rgba(232,121,249,0.06),transparent_55%)]"
      />

      <div className="relative z-10">
        <StatusBar connected={connected} staleMs={staleMs} latest={latest} />

        <motion.main
          variants={staggerRoot}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-[1500px] space-y-8 px-5 py-10 sm:px-8"
        >
          <motion.div
            variants={riseFade}
            className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_440px] xl:items-start"
          >
            <div className="space-y-8">
              <TelemetryGrid latest={latest} />
              <LiveCharts history={history} />
            </div>

            <div className="xl:sticky xl:top-6">
              <ExplainPanel text={explainText} />
            </div>
          </motion.div>

          <motion.div variants={riseFade}>
            <ControlsPanel onSendLine={sendLine} />
          </motion.div>

          <motion.div variants={riseFade}>
            <DiagnosticsPanel diag={diag} connected={connected} lastIngressAt={lastIngressAt} />
          </motion.div>

          <motion.div variants={riseFade}>
            <EventLog events={events} onClear={clearEvents} />
          </motion.div>
        </motion.main>

        <motion.footer
          variants={riseFade}
          initial="hidden"
          animate="show"
          className="mt-16 border-t border-alloy-accent/25 bg-ui-panel/85 px-5 py-10 text-base leading-relaxed text-ui-muted backdrop-blur-sm sm:px-8"
        >
          <div className="mx-auto flex max-w-[1500px] flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="max-w-[80ch]">
              <div className="text-lg font-semibold text-ui-ink">Sentinel Edge — учебный пилот наблюдаемости</div>
              <div className="mt-2">
                Контур без внешних облаков для демонстрации: последовательность USB → bridge (localhost) → эта вкладка
                браузера.
              </div>
            </div>
            <div className="font-mono text-sm text-neon-magenta/95">
              По умолчанию: ws://127.0.0.1:8787 • UI собран на Vite
            </div>
          </div>
        </motion.footer>
      </div>

      <EdgeConsole connected={connected} latest={latest} />
    </div>
  );
}
