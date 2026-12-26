import { Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink } from 'react-router';
import { sound } from './store';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

/** Barra do topo. Fica sobre o fundo colorido da página. */
export function Header({ dark }: { dark?: boolean }) {
  const on = sound.use();
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-3 py-2.5 font-medium transition-colors ${dark ? 'hover:bg-white/15' : 'hover:bg-black/8'} ${isActive ? 'underline decoration-2 underline-offset-6' : ''}`;
  return (
    <header className={`relative z-30 mx-auto flex w-full max-w-[1400px] items-center gap-1 px-4 py-3 sm:px-6 ${dark ? 'text-white' : ''}`}>
      <Link to="/" className="mr-auto flex items-center gap-2.5 rounded-xl py-1 text-xl font-extrabold tracking-tight">
        <img src="/icon.svg" alt="" className="size-9" />
        Cubos
      </Link>
      <nav className="flex items-center text-[15px] sm:text-base">
        <NavLink to="/aprender" className={link}>Aprender</NavLink>
        <NavLink to="/livre" className={link}>Cubo livre</NavLink>
      </nav>
      <button type="button" className="icon-btn" onClick={() => sound.set(!on)} aria-pressed={on} aria-label="Som dos giros" title={on ? 'Desligar som' : 'Ligar som'}>
        {on ? <Volume2 size={20} /> : <VolumeX size={20} />}
      </button>
    </header>
  );
}
