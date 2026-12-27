/** Um tempo do cronômetro. `penalty` segue as regras das competições. */
export interface Solve {
  ms: number;
  /** Momento em que foi salvo. */
  at: number;
  scramble: string;
  penalty?: '+2' | 'dnf';
}

/** Tempo que vale, em milissegundos. Infinity = não terminou (DNF). */
export const value = (s: Solve) => (s.penalty === 'dnf' ? Infinity : s.ms + (s.penalty === '+2' ? 2000 : 0));

/** Média de n: tira o melhor e o pior e faz a média do resto. Dois DNF anulam a média. */
export function averageOf(list: Solve[], n: number, end = list.length): number | null {
  if (end < n) return null;
  const v = list.slice(end - n, end).map(value).sort((a, b) => a - b).slice(1, -1);
  return v.reduce((s, x) => s + x, 0) / v.length;
}

export const best = (list: Solve[]) => (list.length ? Math.min(...list.map(value)) : null);

/** Média simples dos tempos válidos. */
export function mean(list: Solve[]): number | null {
  const v = list.map(value).filter(Number.isFinite);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}

/** 83456 -> "1:23,45". Corta a última casa em vez de arredondar, como nas competições. */
export function clock(ms: number | null): string {
  if (ms === null) return '-';
  if (!Number.isFinite(ms)) return 'DNF';
  const cs = Math.floor(ms / 10);
  const m = Math.floor(cs / 6000);
  const s = ((cs % 6000) / 100).toFixed(2);
  return `${m ? `${m}:${s.padStart(5, '0')}` : s}`.replace('.', ',');
}
