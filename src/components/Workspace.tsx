import { Rotate3d } from 'lucide-react';
import type { ReactNode } from 'react';
import { getInfo } from '../data/puzzles';
import type { PuzzleId } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';
import { Header } from './Layout';
import { PuzzleCanvas } from './PuzzleCanvas';

interface Props {
  id: PuzzleId;
  view: PuzzleView | null;
  onReady: (v: PuzzleView) => void;
  label: string;
  /** Conteúdo sobre o palco, no alto. */
  overlay?: ReactNode;
  children: ReactNode;
}

/** Tela de trabalho: cubo grande sobre a cor dele, painel branco ao lado (ou embaixo, no celular). */
export function Workspace({ id, view, onReady, label, overlay, children }: Props) {
  const info = getInfo(id);
  return (
    <main className={`flex min-h-svh flex-col transition-colors duration-700 lg:h-svh ${info.dark ? 'on-dark' : ''}`} style={{ background: info.field }}>
      <Header dark={info.dark} />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className={`sticky top-0 z-10 h-[44svh] min-h-72 shrink-0 transition-colors duration-700 lg:relative lg:h-auto lg:flex-1 ${info.dark ? 'text-white' : ''}`} style={{ background: info.field }}>
          <PuzzleCanvas id={id} onReady={onReady} label={label} className="absolute inset-0" />
          <div className="pointer-events-none absolute inset-x-4 top-0 sm:inset-x-6 [&>*]:pointer-events-auto">{overlay}</div>
          <button type="button" className="icon-btn absolute right-3 bottom-3" onClick={() => view?.resetCamera()} aria-label="Voltar à vista inicial" title="Voltar à vista inicial">
            <Rotate3d size={24} />
          </button>
        </div>
        <div className="relative z-20 flex-1 rounded-t-[28px] bg-white px-4 pt-6 pb-8 text-ink sm:px-7 lg:w-[480px] lg:flex-none lg:overflow-y-auto lg:rounded-none lg:rounded-tl-[36px] lg:px-9 lg:pt-9 xl:w-[540px]">{children}</div>
      </div>
    </main>
  );
}
