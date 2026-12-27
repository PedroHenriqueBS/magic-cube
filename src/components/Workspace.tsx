import { Rotate3d } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PuzzleId } from '../engine/puzzle';
import type { PuzzleView } from '../three/PuzzleView';
import { Header } from './Layout';
import { PuzzleCanvas } from './PuzzleCanvas';

interface Props {
  id: PuzzleId;
  view: PuzzleView | null;
  onReady: (v: PuzzleView) => void;
  label: string;
  /** Linha discreta no pé do palco. */
  note?: ReactNode;
  /** Conteúdo acima do cubo. */
  top?: ReactNode;
  children: ReactNode;
}

/** Tela de trabalho: o cubo sozinho de um lado, o texto do outro (ou embaixo, no celular). */
export function Workspace({ id, view, onReady, label, note, top, children }: Props) {
  return (
    <main className="flex min-h-svh flex-col bg-stage lg:h-svh">
      <Header wide />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="sticky top-0 z-30 flex h-[40svh] min-h-64 shrink-0 flex-col border-b border-line bg-stage lg:relative lg:z-10 lg:h-auto lg:flex-1 lg:border-b-0">
          {top}
          <PuzzleCanvas id={id} onReady={onReady} label={label} className="min-h-0 flex-1 [mask-image:linear-gradient(to_top,transparent,black_28px)]" />
          <div className="pointer-events-none flex min-h-11 items-center justify-between gap-3 px-4 pb-1 sm:px-8 lg:pb-5">
            <p className="text-sm text-soft">{note}</p>
            <button type="button" className="icon-btn pointer-events-auto -mr-2.5 text-soft hover:text-ink" onClick={() => view?.resetCamera()} aria-label="Voltar à vista inicial" title="Voltar à vista inicial"><Rotate3d size={20} /></button>
          </div>
        </div>
        <div id="painel" className="relative z-20 flex-1 border-line bg-paper px-4 pt-6 pb-8 has-data-footer:pb-0 sm:px-8 lg:w-[460px] lg:flex-none lg:overflow-y-auto lg:border-l lg:px-10 lg:pt-8 xl:w-[500px]">{children}</div>
      </div>
    </main>
  );
}
