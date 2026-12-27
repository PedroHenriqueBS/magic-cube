import { CourseBand, MoreCourses } from '../components/CourseBand';
import { Header, useTitle } from '../components/Layout';

const HOW = [
  ['Escolha um cubo', 'Nunca resolveu nenhum? Comece pelo 2x2 ou pelo 3x3.'],
  ['Faça uma etapa de cada vez', 'Leia, assista aos giros no cubo 3D e repita arrastando as peças.'],
  ['Toque em Próxima etapa', 'O botão fica sempre embaixo. Na última, você resolve um cubo inteiro.'],
];

export default function Learn() {
  useTitle('Aprender | Cubos');
  return (
    <main>
      <Header />
      <div className="wrap pt-8 pb-16">
        <h1 className="text-4xl">Aprender</h1>
        <p className="mt-3 max-w-[58ch] text-lg leading-relaxed text-soft">Cada aula é um caminho de etapas curtas. Você avança uma por uma, no seu ritmo.</p>
        <ol className="mt-8 grid gap-x-10 gap-y-6 rounded-2xl bg-stage p-6 md:grid-cols-3 md:p-8">
          {HOW.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink font-medium text-paper tabular-nums">{i + 1}</span>
              <span><span className="block pt-1.5 leading-snug font-medium">{title}</span><span className="mt-1.5 block leading-relaxed text-soft">{text}</span></span>
            </li>
          ))}
        </ol>
        <h2 className="mt-14 text-3xl">Comece por aqui</h2>
        <CourseBand full />
        <h2 className="mt-14 mb-7 text-3xl">Próximos desafios</h2>
        <MoreCourses />
      </div>
    </main>
  );
}
