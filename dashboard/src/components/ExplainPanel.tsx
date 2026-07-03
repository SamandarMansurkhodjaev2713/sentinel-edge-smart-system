import { AnimatePresence, motion } from 'framer-motion';

import { explainCrossfade } from '../ui/motionPresets';

type Props = {
  text: string;
};

export function ExplainPanel({ text }: Props) {
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="panel h-full border-neon-magenta/20 shadow-[0_0_36px_rgba(232,121,249,0.08)]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-alloy-accent px-3 py-1.5 text-xs font-semibold text-black shadow-glowCyan">
              Поля кадра
            </span>
            <span className="rounded-full border border-neon-magenta/45 px-3 py-1.5 text-xs font-semibold text-neon-magenta">
              MCU → текст
            </span>
          </div>
          <h2 className="panel-title mt-3">
            Интерпретация <span className="font-normal text-neon-magenta">(explain)</span>
          </h2>
          <p className="panel-sub max-w-[58ch]">
            Текст собирается из полей кадров MCU — без внешней модели и без «украшений».
          </p>
        </div>
      </div>

      <div className="mt-5 min-h-[200px] overflow-hidden rounded-xl border border-alloy-accent/35 bg-ui-inset/90 p-5 shadow-inner">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={text.slice(0, 180)}
            variants={explainCrossfade}
            initial="initial"
            animate="animate"
            exit="exit"
            className="max-h-[58vh] overflow-auto whitespace-pre-wrap font-sans text-[16px] leading-[1.75] text-ui-text"
          >
            {text}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
