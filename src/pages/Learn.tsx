import { CourseBand } from '../components/CourseBand';
import { Header, useTitle } from '../components/Layout';

export default function Learn() {
  useTitle('Aprender | Cubos');
  return (
    <main>
      <Header />
      <div className="mx-auto max-w-[1400px] px-4 pt-6 pb-10 sm:px-6">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-6xl">Aprender</h1>
        <p className="mt-4 max-w-[60ch] text-lg text-soft">Nunca resolveu nenhum? Vá de 2x2. Quer logo o clássico? O 3x3 não exige nada antes. As etapas ficam abertas: pode pular para a que quiser.</p>
      </div>
      <CourseBand />
    </main>
  );
}
