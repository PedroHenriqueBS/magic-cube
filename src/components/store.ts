import { useSyncExternalStore } from 'react';

/** Valor guardado no navegador e compartilhado entre componentes. */
function stored<T>(key: string, initial: T) {
  let value = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw) value = JSON.parse(raw) as T;
  } catch {
    // Sem armazenamento (navegação privada): segue com o valor inicial.
  }
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Idem: o valor vale até fechar a página.
      }
      listeners.forEach((l) => l());
    },
    use: () =>
      useSyncExternalStore(
        (l) => {
          listeners.add(l);
          return () => listeners.delete(l);
        },
        () => value,
      ),
  };
}

/** Etapas concluídas, no formato "curso/etapa". */
export const progress = stored<string[]>('cubos:progresso', []);
/** Melhor tempo de cada cubo, em milissegundos. */
export const bests = stored<Record<string, number>>('cubos:recordes', {});
export const sound = stored<boolean>('cubos:som', false);

export function complete(course: string, stage: string) {
  const key = `${course}/${stage}`;
  if (!progress.get().includes(key)) progress.set([...progress.get(), key]);
}

let audio: AudioContext | null = null;

/** Estalo curto de plástico a cada giro, se o som estiver ligado. */
export function click() {
  if (!sound.get()) return;
  audio ??= new AudioContext();
  void audio.resume();
  const t = audio.currentTime;
  const buffer = audio.createBuffer(1, 1400, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 150);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1500 + Math.random() * 900;
  band.Q.value = 1.3;
  const gain = audio.createGain();
  gain.gain.value = 0.55;
  src.connect(band).connect(gain).connect(audio.destination);
  src.start(t);
}
