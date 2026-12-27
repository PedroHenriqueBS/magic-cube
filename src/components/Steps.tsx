import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export interface Step {
  title: string;
  done: boolean;
  to?: string;
  onClick?: () => void;
}

/** Leva ao passo por link ou por clique, conforme o caso. */
function Go({ step, onGo, ...props }: { step: Step; onGo?: () => void; className: string; children: ReactNode; title?: string; 'aria-label'?: string; 'aria-current'?: 'step' }) {
  return step.to ? <Link to={step.to} onClick={onGo} {...props} /> : <button type="button" onClick={() => { step.onClick?.(); onGo?.(); }} {...props} />;
}

/** Lista das etapas com número, nome e marca de concluída. */
export function StepList({ steps, now }: { steps: Step[]; now?: number }) {
  return (
    <ol>
      {steps.map((s, i) => (
        <li key={s.title}>
          <Go step={s} aria-current={i === now ? 'step' : undefined} className="group flex min-h-11 w-full cursor-pointer items-center gap-3 border-b border-line text-left transition-colors hover:border-ink">
            <span className={`w-6 shrink-0 tabular-nums ${i === now ? 'font-medium' : 'text-soft'}`}>{i + 1}</span>
            <span className={i === now ? 'font-medium' : s.done ? 'text-soft' : ''}>{s.title}</span>
            {s.done ? <Check size={17} className="ml-auto shrink-0 text-soft" aria-label="concluída" /> : <ArrowRight size={16} className="ml-auto shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />}
          </Go>
        </li>
      ))}
    </ol>
  );
}

/** Onde a pessoa está: "Etapa 3 de 11", um quadrado numerado por etapa e a lista com os nomes. */
export function Steps({ steps, now, label, aside }: { steps: Step[]; now: number; label: string; aside?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label={label}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium tabular-nums">Etapa {now + 1} de {steps.length}{aside && <span className="font-normal text-soft">{aside}</span>}</p>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mr-1 flex min-h-11 cursor-pointer items-center gap-1 text-sm text-soft hover:text-ink">
          {open ? 'Fechar lista' : 'Ver todas'} <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open ? (
        <div className="rise mt-1"><StepList steps={steps.map((s) => ({ ...s, onClick: s.onClick && (() => { s.onClick!(); setOpen(false); }) }))} now={now} /></div>
      ) : (
        <div className="mt-1 flex gap-1">
          {steps.map((s, i) => (
            <Go key={s.title} step={s} title={s.title} aria-label={`Etapa ${i + 1}: ${s.title}${s.done ? ', concluída' : ''}`} aria-current={i === now ? 'step' : undefined}
              className={`grid h-9 min-w-0 flex-1 cursor-pointer place-items-center rounded-lg text-sm font-medium tabular-nums transition-colors ${i === now ? 'bg-ink text-paper' : s.done ? 'bg-fill-2 hover:bg-line' : 'bg-fill text-soft hover:bg-fill-2 hover:text-ink'}`}>
              {i + 1}
            </Go>
          ))}
        </div>
      )}
    </nav>
  );
}

interface NextBarProps {
  back?: { label: string; go: () => void };
  /** `kind` diz o que é ("Próxima etapa"), `title` diz qual. */
  next?: { kind: string; title: string; go: () => void };
  /** Destaca o botão quando a pessoa terminou o que havia para fazer. */
  strong?: boolean;
  note?: ReactNode;
}

/** Rodapé sempre à vista, com o caminho para a frente escrito por extenso. */
export function NextBar({ back, next, strong, note }: NextBarProps) {
  return (
    <div data-footer className="sticky bottom-0 z-30 -mx-4 mt-auto px-4 pt-8 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10" style={{ background: 'linear-gradient(to bottom, transparent, var(--color-paper) 28px)' }}>
      <div className="border-t border-line pt-3 pb-4">
        {note && <p aria-live="polite" className="mb-2.5 flex min-h-6 items-center gap-2 text-sm text-soft">{note}</p>}
        <div className="flex gap-2">
          {back && <button type="button" className="btn btn-quiet h-14 w-14 shrink-0 px-0" onClick={back.go} aria-label={back.label} title={back.label}><ArrowLeft size={20} /></button>}
          {next && (
            <button type="button" className={`btn h-14 min-w-0 flex-1 justify-between text-left ${strong ? '' : 'btn-soft'}`} onClick={next.go} data-testid="seguir">
              <span className="min-w-0"><span className="block text-sm leading-tight font-normal opacity-75">{next.kind}</span><span className="block truncate leading-snug">{next.title}</span></span>
              <ArrowRight size={20} className="shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
