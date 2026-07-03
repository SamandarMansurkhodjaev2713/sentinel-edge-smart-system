import { motion } from 'framer-motion';

import { formatFsm } from '../domain/explain';
import type { TelFrame } from '../domain/protocol';

type Props = {
  connected: boolean;
  staleMs?: number;
  latest?: TelFrame;
};

function fsmAccent(fsm: number): string {
  switch (fsm) {
    case 2:
      return 'border-alloy-good/60 bg-ui-raised text-ui-ink shadow-glowSoft';
    case 3:
      return 'border-alloy-warn/55 bg-ui-raised text-ui-ink shadow-[0_0_14px_rgba(251,191,36,0.25)]';
    case 4:
      return 'border-alloy-bad/55 bg-ui-raised text-ui-ink shadow-[0_0_14px_rgba(251,113,133,0.35)]';
    case 1:
      return 'border-alloy-trace/55 bg-ui-raised text-ui-ink shadow-glowMagenta';
    case 5:
      return 'border-alloy-accent/55 bg-ui-raised text-ui-ink shadow-glowCyan';
    default:
      return 'border-ui-edge bg-ui-raised text-ui-muted';
  }
}

export function StatusBar({ connected, staleMs, latest }: Props) {
  const fsm = latest?.fsm ?? 0;
  const opsShort = latest ? (latest.ops === 0 ? 'Работа' : 'Стоп') : '—';
  const fresh =
    staleMs === undefined ? 'нет данных' : staleMs > 2500 ? `задержка ≈ ${Math.round(staleMs)} мс` : `≈ ${Math.round(staleMs)} мс`;
  const pillClass = fsmAccent(fsm);

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="border-b border-alloy-accent/25 bg-black/75 shadow-[0_8px_40px_rgba(34,211,238,0.06)] backdrop-blur-lg"
    >
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-6 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-4">
          <motion.div
            whileHover={{ scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            className="grid h-11 w-11 cursor-default place-items-center rounded-xl border border-alloy-accent/50 bg-ui-inset shadow-glowCyan"
          >
            <span className="font-mono text-xs font-bold tracking-tight text-alloy-accent">SE</span>
          </motion.div>
          <div>
            <div className="text-xl font-semibold tracking-tight text-ui-ink">
              Sentinel Edge <span className="text-sm font-medium text-neon-magenta">v0.1</span>
            </div>
            <div className="mt-1 text-base text-ui-muted">Пульт оператора · локальный контур наблюдения</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <motion.div
            layout
            className="inline-flex items-center gap-2.5 rounded-full border border-alloy-accent/35 bg-ui-inset px-4 py-2 shadow-glowSoft"
          >
            <motion.span
              aria-hidden
              className={
                connected
                  ? 'block h-2.5 w-2.5 rounded-full bg-alloy-good shadow-[0_0_12px_rgba(45,212,191,0.85)]'
                  : 'block h-2.5 w-2.5 rounded-full bg-alloy-bad shadow-[0_0_10px_rgba(251,113,133,0.7)]'
              }
              animate={
                connected
                  ? { opacity: [0.75, 1, 0.75], scale: [1, 1.15, 1] }
                  : { opacity: [0.45, 0.9, 0.45], scale: 1 }
              }
              transition={{ duration: connected ? 2.2 : 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span className="text-base font-medium text-ui-text">
              {connected ? 'Связь: активна (localhost)' : 'Связь: разорвана'}
            </span>
          </motion.div>

          <motion.div layout className={[pillClass, 'rounded-full border px-4 py-2 text-sm font-semibold'].join(' ')}>
            АК: {formatFsm(fsm)}
          </motion.div>

          <div className="rounded-full border border-alloy-accent/25 bg-ui-inset px-4 py-2 font-mono text-base text-neon-bright shadow-panel">
            Тик MCU: {latest ? latest.tick : '—'}
          </div>

          <div className="rounded-full border border-alloy-accent/25 bg-ui-inset px-4 py-2 text-base font-medium text-ui-text shadow-panel">
            Режим: {latest ? opsShort : '—'}
          </div>

          <div className="rounded-full border border-alloy-accent/25 bg-ui-inset px-4 py-2 text-base font-medium text-ui-text shadow-panel">
            Поток: {fresh}
          </div>
        </div>
      </div>
    </motion.header>
  );
}
