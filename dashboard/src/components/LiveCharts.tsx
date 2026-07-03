import uPlot from 'uplot';

import type { TelFrame } from '../domain/protocol';

import 'uplot/dist/uPlot.min.css';

import { motion } from 'framer-motion';
import { useLayoutEffect, useMemo, useRef } from 'react';

import { riseFade } from '../ui/motionPresets';

type Props = {
  history: TelFrame[];
};

function ascendingSeries(historyDesc: TelFrame[]) {
  const sliced = historyDesc.slice(0, 720);
  const asc = [...sliced].reverse();

  const xs = new Float64Array(asc.length);
  const l = new Float64Array(asc.length);
  const s = new Float64Array(asc.length);
  const t = new Float64Array(asc.length);
  const score = new Float64Array(asc.length);

  for (let i = 0; i < asc.length; i += 1) {
    const h = asc[i];
    xs[i] = h.tick / 1000;
    l[i] = h.filt.l;
    s[i] = h.filt.s;
    t[i] = h.filt.t;
    score[i] = h.score;
  }

  return { xs, l, s, t, score };
}

const AXIS = [
  {
    stroke: 'rgba(203,213,225,0.55)',
    grid: { stroke: 'rgba(34,211,238,0.18)' },
  },
  {
    stroke: 'rgba(203,213,225,0.5)',
    grid: { stroke: 'rgba(232,121,249,0.12)' },
  },
];

export function LiveCharts({ history }: Props) {
  const boxA = useRef<HTMLDivElement>(null);
  const boxB = useRef<HTMLDivElement>(null);
  const uA = useRef<uPlot | null>(null);
  const uB = useRef<uPlot | null>(null);

  const data = useMemo(() => ascendingSeries(history), [history]);

  useLayoutEffect(() => {
    if (!boxA.current || !boxB.current) return;

    const wA = Math.max(320, boxA.current.clientWidth || 720);
    const wB = Math.max(320, boxB.current.clientWidth || 720);

    uA.current = new uPlot(
      {
        width: wA,
        height: 280,
        scales: {
          x: { time: false },
          y: { range: [0, 1050] },
        },
        series: [
          {},
          { label: 'Свет (сгл)', stroke: 'rgba(34,211,238,0.95)', width: 2 },
          { label: 'Звук (сгл)', stroke: 'rgba(45,212,191,0.92)', width: 2 },
          { label: 'Темп. нормализ.', stroke: 'rgba(232,121,249,0.88)', width: 2 },
        ],
        axes: AXIS,
        legend: { show: true },
      },
      [[], [], [], []],
      boxA.current,
    );

    uB.current = new uPlot(
      {
        width: wB,
        height: 240,
        scales: {
          x: { time: false },
          y: { range: [0, 1050] },
        },
        series: [{}, { label: 'Оценка (score)', stroke: 'rgba(251,191,36,0.95)', width: 2 }],
        axes: AXIS,
        legend: { show: true },
      },
      [[], []],
      boxB.current,
    );

    return () => {
      uA.current?.destroy();
      uB.current?.destroy();
      uA.current = null;
      uB.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (!uA.current || !uB.current) return;

    const { xs, l, s, t, score } = data;

    try {
      uA.current.setData([Array.from(xs), Array.from(l), Array.from(s), Array.from(t)]);
      uB.current.setData([Array.from(xs), Array.from(score)]);
    } catch {
      /* редкий сброс серии во время апдейта буфера */
    }
  }, [data]);

  return (
    <motion.section variants={riseFade} initial="hidden" animate="show" className="grid gap-6">
      <div className="panel">
        <div className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="panel-title">Каналы после фильтра</h2>
            <p className="panel-sub mt-1 max-w-[76ch]">
              По оси X — время на MCU в секундах. В интерфейсе хранится кольцевой буфер (~720 снимков).
            </p>
          </div>
          <span className="shrink-0 self-start rounded-lg border border-neon-magenta/40 bg-black/50 px-3 py-2 font-mono text-sm text-neon-magenta shadow-glowMagenta">
            буфер / прореживание
          </span>
        </div>
        <div ref={boxA} className="w-full pb-1" />
      </div>

      <div className="panel">
        <div className="pb-4">
          <h2 className="panel-title">Индекс отклонения</h2>
          <p className="panel-sub mt-1 max-w-[76ch]">
            Нулевая база условная: число синтезируется на контроллере из вкладов по каналам и логики удержания.
          </p>
        </div>
        <div ref={boxB} className="w-full pb-1" />
      </div>
    </motion.section>
  );
}
