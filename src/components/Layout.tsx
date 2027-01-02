import { useEffect } from 'react';
import { Link, NavLink, Outlet } from 'react-router';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}

const LINKS = [
  ['/aprender', 'Aprender'],
  ['/meu-cubo', 'Meu cubo'],
  ['/cronometro', 'Cronômetro'],
  ['/livre', 'Livre'],
];

export function Header({ wide }: { wide?: boolean }) {
  return (
    <header className={`relative z-30 flex h-16 items-center gap-2 ${wide ? 'w-full px-4 sm:px-8' : 'wrap'}`}>
      <Link to="/" className="mr-auto flex min-h-11 items-center gap-2.5 text-lg font-semibold tracking-tight" aria-label="Cubos, início">
        <img src="/icon.svg" alt="" className="size-7" />
        <span className="hidden sm:inline">Cubos</span>
      </Link>
      <nav className="no-bar flex min-w-0 overflow-x-auto">
        {LINKS.map(([to, name]) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-11 items-center px-2 text-[15px] whitespace-nowrap transition-colors hover:text-ink sm:px-3 ${isActive ? 'font-medium text-ink' : 'text-soft'}`}>{name}</NavLink>
        ))}
      </nav>
    </header>
  );
}

/** Assinatura do autor, no fim das páginas que rolam. */
function Footer() {
  return (
    <footer className="wrap py-3 text-center text-sm text-soft">
      Criado por <a href="https://www.pedrohenriquebs.com.br/" target="_blank" rel="noopener noreferrer" className="inline-block py-3 underline-offset-4 transition-colors hover:text-ink hover:underline">Pedro Henrique</a>
    </footer>
  );
}

export function WithFooter() {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
}
