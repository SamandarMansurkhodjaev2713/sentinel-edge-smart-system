import { motion } from 'framer-motion';

import type { TelFrame } from '../domain/protocol';

type Props = {
  connected: boolean;
  latest?: TelFrame;
};

export function EdgeConsole({ connected, latest }: Props) {
  const tick = latest !== undefined ? String(latest.tick) : '—';
  const score = latest !== undefined ? String(latest.score) : '—';
  const fsm = latest !== undefined ? String(latest.fsm) : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-alloy-accent/35 bg-black/90 px-4 py-3 font-mono text-xs leading-relaxed text-ui-text shadow-[0_-8px_32px_rgba(34,211,238,0.08)] backdrop-blur-md sm:px-8"
    >
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-1">
        <motion.span
          className="font-semibold text-alloy-accent"
          animate={{ opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          [edge.core]
        </motion.span>
        <span className="text-ui-dim">baseline · local</span>
        <span className="hidden text-ui-line sm:inline">|</span>
        <span className="text-ui-muted">ws =</span>
        <span className={connected ? 'text-alloy-good' : 'text-alloy-bad'}>{connected ? 'open' : 'closed'}</span>
        <span className="text-ui-muted"> · tick=</span>
        <span className="text-neon-bright">{tick}</span>
        <span className="text-ui-muted"> · fsm=</span>
        <span className="text-alloy-accent">{fsm}</span>
        <span className="text-ui-muted"> · score=</span>
        <span className="text-neon-magenta">{score}</span>
      </div>
    </motion.div>
  );
}
