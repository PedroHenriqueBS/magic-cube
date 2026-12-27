import { Ellipsis } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { sound, speed } from './store';

/** Botão de reticências com as opções que não precisam ficar à vista. */
export function Menu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" className="icon-btn" aria-expanded={open} aria-label="Opções" title="Opções" onClick={() => setOpen(!open)}><Ellipsis size={20} /></button>
      {open && <div className="rise absolute top-full right-0 z-40 mt-1 w-72 rounded-2xl border border-line bg-paper p-2 shadow-xl shadow-black/10">{children}</div>}
    </div>
  );
}

export function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-left hover:bg-fill">
      {children}
      <span className={`flex h-6 w-10 shrink-0 rounded-lg p-0.5 transition-colors ${on ? 'bg-ink' : 'bg-fill-2'}`}><span className={`size-5 rounded-md bg-paper transition-transform ${on ? 'translate-x-4' : ''}`} /></span>
    </button>
  );
}

export function SoundOption() {
  return <Toggle on={sound.use()} set={sound.set}>Som dos giros</Toggle>;
}

export function SpeedOption() {
  const now = speed.use();
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-3" role="group" aria-label="Velocidade">
      Velocidade
      <div className="flex rounded-lg bg-fill">
        {[0.5, 1, 2].map((v) => (
          <button key={v} type="button" aria-pressed={now === v} onClick={() => speed.set(v)} className={`min-h-9 min-w-11 cursor-pointer rounded-lg text-sm ${now === v ? 'bg-ink font-medium text-paper' : 'text-soft hover:text-ink'}`}>{String(v).replace('.', ',')}×</button>
        ))}
      </div>
    </div>
  );
}
