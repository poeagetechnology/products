export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function padNum(n: number, len = 4): string {
  return String(n).padStart(len, '0');
}

export function makeCode(prefix: string, seq: number, year = '26'): string {
  return `${prefix}-${year}-${padNum(seq, 4)}`;
}

export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
