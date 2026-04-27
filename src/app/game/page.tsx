import Link from 'next/link';
import DragDropArea from '@/components/game/DragDropArea';
import { sampleQuestions } from '@/data/sampleQuestions';

export default function GamePage() {
  const question = sampleQuestions[0];

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,_#dbeafe_0%,_#e0f2fe_35%,_#fef3c7_100%)] px-4 py-8 md:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-sky-700">Level {question.level}</p>
            <h1 className="text-3xl font-black text-slate-900 md:text-4xl">Rollercoaster Track Builder</h1>
          </div>
          <Link
            href="/"
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-slate-500"
          >
            回到首頁
          </Link>
        </div>

        <DragDropArea question={question} />
      </div>
    </main>
  );
}
