import type { EvtFrame, TelFrame } from './protocol';

/** Подписи состояний FSM для оператора */
export const FSM_LABELS = [
  'Инициализация',
  'Калибровка',
  'Норма',
  'Внимание',
  'Аномалия',
  'Восстановление',
] as const;

/** Каналы для объясняющего текста */
export const CHANNEL_LABELS = ['Свет (АЦП)', 'Звук (огибающая)', 'Температура (норм.)'] as const;

export function formatFsm(n: number): string {
  return FSM_LABELS[n] ?? `Неизвестное состояние (${n})`;
}

export function describeContribMask(mask: number): string {
  const parts: string[] = [];
  if (mask & 1) parts.push('значимое отклонение по освещённости');
  if (mask & 2) parts.push('значимое отклонение по звуковому каналу');
  if (mask & 4) parts.push('значимое отклонение по температуре');
  if (mask & 8) parts.push('одновременный вклад нескольких каналов');
  return parts.length ? parts.join('; ') : 'сильных локальных вкладов нет';
}

export function explainFromEvt(e: EvtFrame): string {
  const fsmName = formatFsm(e.fsmKind);
  const dom = CHANNEL_LABELS[e.dominant] ?? `канал ${e.dominant}`;
  return [
    `Переход состояния: ${fsmName}.`,
    `Важность: ${e.severity}/3; интегральная оценка: ${e.score}.`,
    `Причины (маска вкладов): ${describeContribMask(e.contribMask)}.`,
    `Доминирующий вклад: ${dom}; частные вклады L/S/T: ${e.cL} / ${e.cS} / ${e.cT}.`,
    `Биты действий: ${e.action} — низкоуровневое назначение (индикация / звук / реле) задаёт прошивка.`,
  ].join(' ');
}

export function explainFromTelemetry(t: TelFrame): string {
  const fsmName = formatFsm(t.fsm);
  const dom = CHANNEL_LABELS[t.dominant] ?? `канал ${t.dominant}`;
  const mode = t.ops === 0 ? 'РАБОТА' : 'СТОП';
  return [
    `Текущий режим автомата: ${fsmName} (${mode}).`,
    `Оценка отклонения (score): ${t.score}; на MCU суммирует отклонения после медленной «нормы» — экспоненциальное сглаживание базиса и короткое скользящее среднее.`,
    `Наибольший вклад сейчас: ${dom}.`,
    `Сигналы: сырой(${t.raw.l},${t.raw.s},${t.raw.t}) → сглаж.(${t.filt.l},${t.filt.s},${t.filt.t}); базис(${t.base.l},${t.base.s},${t.base.t}); отклонения Δ(${t.dev.l},${t.dev.s},${t.dev.t}).`,
  ].join(' ');
}
