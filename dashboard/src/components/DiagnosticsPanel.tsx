import { motion } from 'framer-motion';

import type { DiagCounters } from '../state/store';

import { riseFade } from '../ui/motionPresets';

export type DiagnosticsPanelProps = {
  diag: DiagCounters;
  connected: boolean;
  lastIngressAt?: number;
};

export function DiagnosticsPanel({ diag, connected, lastIngressAt }: DiagnosticsPanelProps) {
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  const freshMs = lastIngressAt === undefined ? undefined : Math.max(0, now - lastIngressAt);

  const rows: Array<[string, string]> = [
    ['Транспорт WebSocket', connected ? 'localhost: открыт' : 'недоступен (нет bridge/UI сокета)'],
    [
      'Свежесть кадров (монотаймер вкладки)',
      freshMs === undefined ? 'нет успешной расшифровки' : `${freshMs.toFixed(0)} мс с последнего корректного кадра`,
    ],
    ['Всего строк на интерфейс', String(diag.lines)],
    ['Отброшено строк', `КС: ${diag.checksumFail} · разбор: ${diag.parseFail}`],
  ];

  return (
    <motion.section variants={riseFade} initial="hidden" animate="show" className="panel">
      <h2 className="panel-title">Диагностика контура связи</h2>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {rows.map(([title, body]) => (
          <motion.div
            key={title}
            variants={riseFade}
            whileHover={{ y: -2 }}
            className="rounded-xl border border-alloy-accent/22 bg-black/45 p-5 shadow-inner transition-shadow hover:shadow-glowSoft"
          >
            <div className="text-sm font-semibold leading-snug text-ui-text">{title}</div>
            <div className="mt-2 font-mono text-base leading-relaxed text-ui-text">{body}</div>
          </motion.div>
        ))}
      </div>

      <motion.div
        layout
        className="mt-5 rounded-xl border border-ui-edge bg-ui-inset/80 p-5 text-base leading-relaxed text-ui-muted"
      >
        Контур пилота: MCU добавляет XOR‑контрольную сумму к исходящим строкам. Интерфейс отфильтровывает искажённые кадры,
        чтобы графики не «пилились» обрывами. Команды к контроллеру трактуются как действия локального оператора и пока без
        обратной КС по выбранному упрощению протокола.
      </motion.div>
    </motion.section>
  );
}
