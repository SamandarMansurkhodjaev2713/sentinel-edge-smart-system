import type { Variants } from 'framer-motion';

export const pageEase = [0.22, 1, 0.36, 1] as const;

/** Спокойное появление страницы: дети выходят по очереди с небольшим сдвигом вверх */
export const staggerRoot: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.3, ease: pageEase, staggerChildren: 0.065, delayChildren: 0.05 },
  },
};

/** Fade + slide ~12px, без резкой пружины */
export const riseFade: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: pageEase },
  },
};

/** Карточки телеметрии в сетке */
export const tileStagger: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: pageEase },
  },
};

/** Мягкое появление текста в блоке интерпретации */
export const explainCrossfade: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.38, ease: pageEase } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.22, ease: pageEase } },
};
