export type TelFrame = {
  proto: number;
  seq: number;
  tick: number;
  raw: { l: number; s: number; t: number };
  filt: { l: number; s: number; t: number };
  base: { l: number; s: number; t: number };
  dev: { l: number; s: number; t: number };
  score: number;
  fsm: number;
  ops: number;
  dominant: number;
};

export type EvtFrame = {
  proto: number;
  seq: number;
  tick: number;
  fsmKind: number;
  severity: number;
  contribMask: number;
  score: number;
  action: number;
  dominant: number;
  cL: number;
  cS: number;
  cT: number;
};

export function xorChecksum8(body: string): number {
  let x = 0;
  for (let i = 0; i < body.length; i += 1) {
    x ^= body.charCodeAt(i) & 255;
  }
  return x & 255;
}

export function splitChecksumLine(line: string): { body: string; cs: number } | null {
  const idx = line.lastIndexOf(',');
  if (idx <= 0) return null;
  const body = line.slice(0, idx);
  const cs = Number(line.slice(idx + 1));
  if (!Number.isFinite(cs)) return null;
  return { body, cs: cs & 255 };
}

export function verifyFramedLine(line: string): boolean {
  const parts = splitChecksumLine(line);
  if (!parts) return false;
  return xorChecksum8(parts.body) === parts.cs;
}

export function parseTelBody(body: string): TelFrame | null {
  const p = body.split(',');
  if (p.length < 20) return null;
  if (p[0] !== 'TEL') return null;
  const nums = p.slice(1, 20).map((x) => Number(x));
  if (nums.some((n) => !Number.isFinite(n))) return null;

  const [
    proto,
    seq,
    tick,
    rawL,
    rawS,
    rawT,
    fL,
    fS,
    fT,
    bL,
    bS,
    bT,
    dL,
    dS,
    dT,
    score,
    fsm,
    ops,
    dominant,
  ] = nums;

  return {
    proto,
    seq,
    tick,
    raw: { l: rawL, s: rawS, t: rawT },
    filt: { l: fL, s: fS, t: fT },
    base: { l: bL, s: bS, t: bT },
    dev: { l: dL, s: dS, t: dT },
    score,
    fsm,
    ops,
    dominant,
  };
}

export function parseEvtBody(body: string): EvtFrame | null {
  const p = body.split(',');
  if (p.length < 13) return null;
  if (p[0] !== 'EVT') return null;

  const head = p.slice(1, 10).map((x) => Number(x));
  const tail = p.slice(10, 13).map((x) => Number(x));
  if (head.some((n) => !Number.isFinite(n)) || tail.some((n) => !Number.isFinite(n))) {
    return null;
  }

  const [proto, seq, tick, fsmKind, severity, contribMask, score, action, dominant] = head;
  const [cL, cS, cT] = tail;

  return {
    proto,
    seq,
    tick,
    fsmKind,
    severity,
    contribMask,
    score,
    action,
    dominant,
    cL,
    cS,
    cT,
  };
}
