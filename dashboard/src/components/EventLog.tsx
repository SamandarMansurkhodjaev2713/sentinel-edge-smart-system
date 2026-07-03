import { AnimatePresence, motion } from 'framer-motion';

import type { UiEvent } from '../state/store';

import { riseFade } from '../ui/motionPresets';

type Props = {
  events: UiEvent[];
  onClear: () => void;
};

function severityTone(sev: UiEvent['severity']): string {
  switch (sev) {
    case 3:
      return 'border-alloy-bad/50 bg-black/50 shadow-[0_0_16px_rgba(251,113,133,0.15)]';
    case 2:
      return 'border-alloy-warn/45 bg-black/50 shadow-[0_0_14px_rgba(251,191,36,0.12)]';
    case 1:
      return 'border-alloy-trace/45 bg-black/50 shadow-[0_0_14px_rgba(232,121,249,0.15)]';
    default:
      return 'border-alloy-accent/25 bg-black/40';
  }
}

export function EventLog({ events, onClear }: Props) {
  return (
    <motion.section variants={riseFade} initial="hidden" animate="show" className="panel">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="panel-title">Журнал событий</h2>
          <p className="panel-sub mt-2 max-w-[72ch]">
            Только сообщения прошивки (EVT и служебные строки приветствия). Без симулированных событий.
          </p>
        </div>
        <motion.button
          whileHover={{ y: -2, boxShadow: '0 0 24px rgba(34,211,238,0.35)' }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-lg border border-alloy-accent/50 bg-ui-raised px-5 py-3 text-base font-semibold text-alloy-accent shadow-glowSoft transition-colors hover:bg-alloy-accent/15"
        >
          Очистить
        </motion.button>
      </div>

      <div className="relative mt-5">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-8 rounded-t-xl bg-gradient-to-b from-alloy-accent/10 to-transparent" />

        <div className="grid max-h-[400px] gap-3 overflow-auto pr-1">
          <AnimatePresence initial={false}>
            {events.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-xl border border-dashed border-neon-magenta/35 bg-black/35 px-5 py-12 text-center text-lg text-ui-muted shadow-inner"
              >
                Журнал пуст. Смена состояния MCU создаёт запись здесь автоматически.
              </motion.div>
            ) : (
              events.map((e, idx) => (
                <motion.div
                  key={e.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.26, delay: Math.min(idx, 6) * 0.01, ease: [0.22, 1, 0.36, 1] }}
                  className={['rounded-xl border px-5 py-4', severityTone(e.severity)].join(' ')}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-lg font-semibold text-ui-ink">{e.title}</div>
                    <time className="font-mono text-sm tabular-nums text-ui-dim">{new Date(e.ts).toLocaleTimeString('ru-RU')}</time>
                  </div>
                  <div className="mt-2 text-base leading-relaxed text-ui-text">{e.detail}</div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}
