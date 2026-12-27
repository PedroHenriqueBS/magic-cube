import { Link } from 'react-router';

export interface Step {
  title: string;
  done: boolean;
  to?: string;
  onClick?: () => void;
}

/** Progresso em uma linha fina. Cada trecho é um atalho para a etapa. */
export function Steps({ steps, now, label }: { steps: Step[]; now: number; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1">
      {steps.map((s, i) => {
        const cls = 'group flex h-8 min-w-0 flex-1 cursor-pointer items-center';
        const bar = <span className={`w-full rounded-full transition-all duration-300 group-hover:h-2 ${i === now ? 'h-1.5 bg-ink' : s.done ? 'h-1 bg-soft' : 'h-1 bg-fill-2'}`} />;
        const props = { title: s.title, 'aria-label': `${i + 1}: ${s.title}${s.done ? ', concluída' : ''}`, 'aria-current': i === now ? ('step' as const) : undefined, className: cls };
        return s.to ? <Link key={s.title} to={s.to} {...props}>{bar}</Link> : <button key={s.title} type="button" onClick={s.onClick} {...props}>{bar}</button>;
      })}
    </nav>
  );
}
