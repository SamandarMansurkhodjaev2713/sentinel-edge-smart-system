import type { ReactNode } from 'react';

import { motion } from 'framer-motion';

import { riseFade } from '../ui/motionPresets';

type Props = {
  onSendLine: (text: string) => void;
};

const secondary =
  'rounded-lg border border-alloy-accent/65 bg-transparent px-5 py-3 text-base font-semibold text-alloy-accent shadow-none transition-all duration-200 hover:border-alloy-accent hover:bg-alloy-accent/12 hover:shadow-glowSoft disabled:opacity-40';

function PrimaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      className="rounded-lg border border-alloy-accent bg-alloy-accent px-6 py-3 text-base font-semibold text-black shadow-glowCyan transition-shadow duration-200 hover:shadow-[0_0_36px_rgba(34,211,238,0.65)] disabled:opacity-40"
      onClick={onClick}
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.button>
  );
}

function SecondaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      className={secondary}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.button>
  );
}

function GhostButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      className="rounded-lg border border-neon-magenta/45 bg-ui-raised/90 px-4 py-2.5 text-sm font-medium leading-snug text-neon-magenta shadow-none transition-all hover:border-neon-magenta/75 hover:shadow-glowMagenta disabled:opacity-40"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.18 }}
    >
      {children}
    </motion.button>
  );
}

export function ControlsPanel({ onSendLine }: Props) {
  return (
    <motion.section variants={riseFade} initial="hidden" animate="show" className="panel">
      <h2 className="panel-title">Управление</h2>
      <p className="panel-sub mt-2 max-w-[82ch]">
        Команды уходят в USB‑Serial через bridge текстом. Реле в пилоте включается прошивкой только в режиме
        <span className="font-semibold text-neon-magenta"> «Аномалия»</span> — как часть заданной политики, а не как
        «локальный GPT».
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <PrimaryButton onClick={() => onSendLine('START')}>Запуск →</PrimaryButton>
        <SecondaryButton onClick={() => onSendLine('STOP')}>Стоп</SecondaryButton>
        <SecondaryButton onClick={() => onSendLine('RECAL')}>Калибровка заново</SecondaryButton>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-alloy-accent/25 bg-black/45 p-5 shadow-inner">
          <div className="text-lg font-semibold text-ui-ink">Чувствительность порогов (MCU)</div>
          <div className="mt-2 font-mono text-sm text-ui-muted">
            Формат строки:&nbsp;<span className="text-alloy-accent">SET,&lt;ключ&gt;,&lt;число&gt;</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <GhostButton onClick={() => onSendLine('SET,4,260')}>Мягче «внимание»: ключ 4 → 260</GhostButton>
            <GhostButton onClick={() => onSendLine('SET,4,360')}>Жёстче «внимание»: ключ 4 → 360</GhostButton>
            <GhostButton onClick={() => onSendLine('SET,8,550')}>Удержание аномалии: ключ 8 → 550 мс</GhostButton>
          </div>
        </div>

        <div className="rounded-xl border border-alloy-accent/25 bg-black/45 p-5 shadow-inner">
          <div className="text-lg font-semibold text-ui-ink">Усилие канала «Звук»</div>
          <p className="mt-2 text-base leading-relaxed text-ui-muted">
            Ключ 2 задаёт коэффициент на MCU; см. файл настроек в репозитории.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <GhostButton onClick={() => onSendLine('SET,2,360')}>Звук весомее (ключ 2 → 360)</GhostButton>
            <GhostButton onClick={() => onSendLine('SET,2,260')}>Звук слабее (ключ 2 → 260)</GhostButton>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
