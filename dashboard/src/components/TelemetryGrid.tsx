import { motion } from 'framer-motion';

import { staggerRoot, tileStagger } from '../ui/motionPresets';
import type { TelFrame } from '../domain/protocol';

type Props = {
  latest?: TelFrame;
};

function Tile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <motion.article
      variants={tileStagger}
      whileHover={{
        y: -4,
        transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
      }}
      className="rounded-xl border border-alloy-accent/20 bg-ui-raised/95 p-5 shadow-panel transition-shadow duration-300 hover:border-alloy-accent/55 hover:shadow-[0_0_28px_rgba(34,211,238,0.22)]"
    >
      <div className="text-sm font-semibold leading-snug text-ui-muted">{label}</div>
      <motion.div layout className="mt-3 font-mono text-3xl tabular-nums tracking-tight text-ui-ink">
        {value}
      </motion.div>
      {sub ? (
        <div className="mt-3 border-t border-ui-line pt-3 font-mono text-sm leading-relaxed text-ui-dim">{sub}</div>
      ) : null}
    </motion.article>
  );
}

export function TelemetryGrid({ latest }: Props) {
  if (!latest) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="panel border-dashed border-neon-magenta/35"
      >
        <p className="panel-title">Телеметрия</p>
        <p className="panel-sub max-w-[72ch]">
          Нет данных с платы. Запустите bridge к COM‑порту и убедитесь, что сокет localhost доступен для интерфейса.
        </p>
      </motion.section>
    );
  }

  const domNames = ['свет', 'звук', 'темп.'] as const;
  const dom = domNames[latest.dominant] ?? `#${latest.dominant}`;

  return (
    <section className="panel">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-alloy-accent/50 bg-alloy-accent/12 px-3 py-1.5 text-xs font-semibold text-alloy-accent shadow-glowSoft">
          Снимок Edge
        </span>
        <span className="rounded-full border border-neon-magenta/45 px-3 py-1.5 text-xs font-semibold text-neon-magenta">
          Локально · MCU
        </span>
      </div>
      <div className="mb-6">
        <h2 className="panel-title">Текущий снимок</h2>
        <p className="panel-sub max-w-[78ch]">
          Значения с платы; «сгл» — сглаженный канал после медианы и среднего.
        </p>
      </div>

      <motion.div variants={staggerRoot} initial="hidden" animate="show" className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Tile
          label="Освещённость (АЦП)"
          value={String(latest.raw.l)}
          sub={`сырой → сгл ${latest.filt.l} · базис ${latest.base.l} · Δ ${latest.dev.l}`}
        />
        <Tile
          label="Звук (огибающая)"
          value={String(latest.raw.s)}
          sub={`сырой → сгл ${latest.filt.s} · базис ${latest.base.s} · Δ ${latest.dev.s}`}
        />
        <Tile
          label="Температура"
          value={String(latest.raw.t)}
          sub={`АЦП сырья; на норм. шкале: сгл ${latest.filt.t} · базис ${latest.base.t} · Δ ${latest.dev.t}`}
        />
        <Tile label="Отклонение (score)" value={String(latest.score)} sub={`Приоритет по вкладу: ${dom}; кадр #${latest.seq}`} />
        <Tile label="Протокол" value={`v${latest.proto}`} sub="Версия кадров TEL на линии" />
        <Tile
          label="Команда хоста"
          value={latest.ops === 0 ? 'работа' : 'стоп'}
          sub={latest.ops === 0 ? 'Мониторинг разрешён' : 'MCU приглушает эскалации'}
        />
      </motion.div>
    </section>
  );
}
