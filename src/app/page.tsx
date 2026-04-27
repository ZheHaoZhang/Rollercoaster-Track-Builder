import Link from 'next/link';
import { sampleQuestions } from '@/data/sampleQuestions';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#dbeafe,_#fef3c7_60%,_#fde68a)] px-6 py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <section className="grid gap-8 rounded-[2rem] bg-white/85 p-8 shadow-2xl backdrop-blur md:grid-cols-[1.1fr_0.9fr] md:p-12">
          <div className="space-y-6">
            <span className="inline-flex rounded-full bg-sky-100 px-4 py-2 text-sm font-bold text-sky-700">
              EdTech grammar game
            </span>
            <div className="space-y-4">
              <h1 className="text-4xl font-black tracking-tight text-slate-900 md:text-6xl">
                瘋狂雲霄飛車：
                <br />
                軌道修復大師
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-700">
                在雲霄飛車掉下去之前，把英文單字拖曳成正確句子。金色發光軌道就是今天要特別記住的目標單字。
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/game"
                className="rounded-full bg-slate-900 px-6 py-3 text-base font-bold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
              >
                開始遊戲
              </Link>
              <a
                href="#features"
                className="rounded-full border border-slate-300 bg-white px-6 py-3 text-base font-bold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-500"
              >
                看玩法特色
              </a>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-slate-900 p-8 text-white shadow-inner">
            <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(56,189,248,0.2),transparent_35%,rgba(250,204,21,0.3))]" />
            <div className="relative space-y-5">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-300">
                <span>示範題目</span>
                <span>{sampleQuestions.length} levels</span>
              </div>
              <div className="rounded-3xl bg-white/10 p-5 backdrop-blur">
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-yellow-300">Target words</p>
                <div className="mb-5 flex flex-wrap gap-3">
                  {sampleQuestions[0].targetWords.map((word) => (
                    <span
                      key={word}
                      className="rounded-full border border-yellow-300/80 bg-yellow-300/20 px-4 py-2 text-sm font-bold text-yellow-100 shadow-[0_0_18px_rgba(250,204,21,0.35)]"
                    >
                      {word}
                    </span>
                  ))}
                </div>
                <p className="text-sm leading-7 text-slate-200">
                  {sampleQuestions[0].originalSentence}
                </p>
              </div>
              <div className="grid gap-3 text-sm text-slate-200">
                <div className="rounded-2xl bg-white/10 px-4 py-3">拖曳或點擊單字，把它們接到句子軌道上。</div>
                <div className="rounded-2xl bg-white/10 px-4 py-3">全部放好後檢查答案，正確就會觸發過場動畫。</div>
                <div className="rounded-2xl bg-white/10 px-4 py-3">教師可透過 OCR API 匯入題庫圖片或 JSON 題組。</div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: '手機與桌面拖曳',
              description: '使用 dnd-kit 支援滑鼠、觸控與鍵盤排序，適合教室投影與平板操作。',
            },
            {
              title: '黃金軌道記憶點',
              description: '目標單字自帶發光視覺與節奏動畫，讓背單字和遊戲回饋連在一起。',
            },
            {
              title: 'OCR 題庫匯入',
              description: '已提供 /api/ocr，可用圖片辨識自動拆句，再轉成可玩的單字軌道。',
            },
          ].map((feature) => (
            <article key={feature.title} className="rounded-[1.75rem] bg-white/80 p-6 shadow-lg backdrop-blur">
              <h2 className="mb-3 text-xl font-black text-slate-900">{feature.title}</h2>
              <p className="text-sm leading-7 text-slate-700">{feature.description}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
