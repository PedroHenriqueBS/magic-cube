import { CourseBand } from '../components/CourseBand';
import { Header, useTitle } from '../components/Layout';

export default function Learn() {
  useTitle('Aprender | Cubos');
  return (
    <main>
      <Header />
      <div className="wrap pt-8 pb-16">
        <h1 className="text-4xl">Aprender</h1>
        <p className="mt-3 max-w-[58ch] text-lg leading-relaxed text-soft">Nunca resolveu nenhum? Vá de 2x2. Quer logo o clássico? O 3x3 não exige nada antes.</p>
        <CourseBand full />
      </div>
    </main>
  );
}
