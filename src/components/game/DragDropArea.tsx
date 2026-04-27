'use client';

import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { DndContext, type DragEndEvent, PointerSensor, TouchSensor, closestCenter, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';
import clsx from 'clsx';
import { motion } from 'framer-motion';
import { TrackBlock } from '@/components/game/TrackBlock';
import type { Question, TrackBlock as TrackBlockType } from '@/types/game';
import { calculateScore, createTrackBlocks, formatTime, generateHint, getDifficultyColor, getDifficultyLabel } from '@/utils/gameLogic';

const BANK_ID = 'track-bank';
const SENTENCE_ID = 'sentence-track';

function normalizePlacedBlocks(blocks: TrackBlockType[]): TrackBlockType[] {
  return blocks.map((block, index) => ({
    ...block,
    position: index,
    isPlaced: true,
  }));
}

function TrackLane({
  id,
  title,
  description,
  children,
  isSentence,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
  isSentence?: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });

  return (
    <section
      ref={setNodeRef}
      className={clsx(
        'rounded-[2rem] border p-5 shadow-lg transition',
        isSentence ? 'bg-white/90' : 'bg-slate-900/90 text-white',
        isOver && 'border-sky-400 shadow-sky-200'
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className={clsx('text-xl font-black', isSentence ? 'text-slate-900' : 'text-white')}>{title}</h2>
          <p className={clsx('text-sm', isSentence ? 'text-slate-600' : 'text-slate-300')}>{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function DragDropArea({ question }: { question: Question }) {
  const totalTime = Math.max(question.metadata.estimatedTime, 30);
  const initialBlocks = useMemo(() => createTrackBlocks(question), [question]);
  const [bankBlocks, setBankBlocks] = useState<TrackBlockType[]>(initialBlocks);
  const [placedBlocks, setPlacedBlocks] = useState<TrackBlockType[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(totalTime);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isSolved, setIsSolved] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } })
  );

  useEffect(() => {
    setBankBlocks(initialBlocks);
    setPlacedBlocks([]);
    setTimeRemaining(totalTime);
    setHintMessage(null);
    setFeedback(null);
    setScore(0);
    setIsSolved(false);
  }, [initialBlocks, totalTime]);

  useEffect(() => {
    if (isSolved || timeRemaining <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeRemaining((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isSolved, timeRemaining]);

  const placedIds = placedBlocks.map((block) => block.id);
  const bankIds = bankBlocks.map((block) => block.id);

  const clearFeedbackState = () => {
    setFeedback(null);
    setHintMessage(null);
    setPlacedBlocks((current) => current.map((block) => ({ ...block, isCorrect: undefined })));
  };

  const findContainer = (id: string) => {
    if (id === BANK_ID || bankBlocks.some((block) => block.id === id)) {
      return BANK_ID;
    }
    if (id === SENTENCE_ID || placedBlocks.some((block) => block.id === id)) {
      return SENTENCE_ID;
    }
    return null;
  };

  const resetBoard = () => {
    setBankBlocks(initialBlocks);
    setPlacedBlocks([]);
    setTimeRemaining(totalTime);
    setHintMessage(null);
    setFeedback(null);
    setScore(0);
    setIsSolved(false);
  };

  const placeByClick = (blockId: string) => {
    clearFeedbackState();
    const nextBlock = bankBlocks.find((block) => block.id === blockId);
    if (!nextBlock || placedBlocks.length >= question.correctOrder.length) {
      return;
    }

    setBankBlocks((current) => current.filter((block) => block.id !== blockId));
    setPlacedBlocks((current) =>
      normalizePlacedBlocks([...current, { ...nextBlock, isPlaced: true }]).map((block) => ({
        ...block,
        isCorrect: undefined,
      }))
    );
  };

  const removeByClick = (blockId: string) => {
    clearFeedbackState();
    const target = placedBlocks.find((block) => block.id === blockId);
    if (!target) {
      return;
    }

    setPlacedBlocks((current) =>
      normalizePlacedBlocks(current.filter((block) => block.id !== blockId)).map((block) => ({
        ...block,
        isCorrect: undefined,
      }))
    );
    setBankBlocks((current) => [
      ...current,
      { ...target, isPlaced: false, position: -1, isCorrect: undefined },
    ]);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over) {
      return;
    }

    clearFeedbackState();

    const activeId = String(active.id);
    const overId = String(over.id);
    const source = findContainer(activeId);
    const destination = findContainer(overId);

    if (!source || !destination) {
      return;
    }

    if (source === destination) {
      if (source === BANK_ID) {
        const oldIndex = bankBlocks.findIndex((block) => block.id === activeId);
        const newIndex = overId === BANK_ID ? bankBlocks.length - 1 : bankBlocks.findIndex((block) => block.id === overId);
        if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
          setBankBlocks((current) => arrayMove(current, oldIndex, newIndex));
        }
        return;
      }

      const oldIndex = placedBlocks.findIndex((block) => block.id === activeId);
      const newIndex = overId === SENTENCE_ID ? placedBlocks.length - 1 : placedBlocks.findIndex((block) => block.id === overId);
      if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
        setPlacedBlocks((current) => normalizePlacedBlocks(arrayMove(current, oldIndex, newIndex)));
      }
      return;
    }

    if (source === BANK_ID && destination === SENTENCE_ID) {
      const dragged = bankBlocks.find((block) => block.id === activeId);
      if (!dragged || placedBlocks.length >= question.correctOrder.length) {
        return;
      }

      const insertIndex = overId === SENTENCE_ID ? placedBlocks.length : placedBlocks.findIndex((block) => block.id === overId);
      const nextPlaced = [...placedBlocks];
      nextPlaced.splice(insertIndex < 0 ? placedBlocks.length : insertIndex, 0, {
        ...dragged,
        isPlaced: true,
      });

      setBankBlocks((current) => current.filter((block) => block.id !== activeId));
      setPlacedBlocks(normalizePlacedBlocks(nextPlaced));
      return;
    }

    if (source === SENTENCE_ID && destination === BANK_ID) {
      const dragged = placedBlocks.find((block) => block.id === activeId);
      if (!dragged) {
        return;
      }

      const insertIndex = overId === BANK_ID ? bankBlocks.length : bankBlocks.findIndex((block) => block.id === overId);
      const nextBank = [...bankBlocks];
      nextBank.splice(insertIndex < 0 ? bankBlocks.length : insertIndex, 0, {
        ...dragged,
        isPlaced: false,
        position: -1,
        isCorrect: undefined,
      });

      setPlacedBlocks((current) => normalizePlacedBlocks(current.filter((block) => block.id !== activeId)));
      setBankBlocks(nextBank);
    }
  };

  const checkAnswer = () => {
    if (placedBlocks.length !== question.correctOrder.length) {
      setFeedback('先把所有軌道方塊都放上去，再來檢查答案。');
      return;
    }

    const checkedBlocks = placedBlocks.map((block, index) => ({
      ...block,
      isCorrect: block.word === question.correctOrder[index],
    }));
    const answerIsCorrect = checkedBlocks.every((block) => block.isCorrect);

    setPlacedBlocks(checkedBlocks);

    if (!answerIsCorrect) {
      setFeedback('還差一點點，再調整一次軌道順序。');
      return;
    }

    const finalScore = calculateScore({
      isCorrect: true,
      timeUsed: totalTime - timeRemaining,
      timeLimit: totalTime,
      targetWordCount: question.targetWords.length,
      mistakes: 0,
      difficulty: question.metadata.difficulty,
    });

    setScore(finalScore);
    setFeedback('太棒了！雲霄飛車順利通過，金幣全部收集完成。');
    setIsSolved(true);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <section className="space-y-6">
        <div className="rounded-[2rem] bg-white/85 p-6 shadow-xl backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <span className={clsx('inline-flex rounded-full bg-slate-100 px-4 py-2 text-sm font-bold', getDifficultyColor(question.metadata.difficulty))}>
                {getDifficultyLabel(question.metadata.difficulty)}
              </span>
              <h2 className="text-2xl font-black text-slate-900">{question.originalSentence}</h2>
              <p className="text-sm leading-7 text-slate-600">{question.hints?.grammar}</p>
            </div>

            <div className="grid min-w-[180px] gap-3 rounded-[1.5rem] bg-slate-900 p-4 text-white shadow-lg">
              <div className="flex items-center justify-between text-sm">
                <span>剩餘時間</span>
                <strong className="text-lg">{formatTime(timeRemaining)}</strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>目標單字</span>
                <strong>{question.targetWords.length} 個</strong>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>分數</span>
                <strong>{score}</strong>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {question.targetWords.map((word) => (
              <span
                key={word}
                className="rounded-full border border-yellow-400/80 bg-yellow-300 px-4 py-2 text-sm font-black text-yellow-950 shadow-[0_0_18px_rgba(250,204,21,0.35)]"
              >
                {word}
              </span>
            ))}
          </div>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="space-y-6">
            <TrackLane id={SENTENCE_ID} title="句子軌道" description="把單字拖到這裡，依正確文法排序。" isSentence>
              <SortableContext items={placedIds} strategy={rectSortingStrategy}>
                <div className="grid min-h-[180px] gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {placedBlocks.map((block) => (
                    <TrackBlock
                      key={block.id}
                      block={block}
                      isInDropZone
                      onClick={() => removeByClick(block.id)}
                    />
                  ))}

                  {placedBlocks.length === 0 &&
                    question.correctOrder.map((_, index) => (
                      <div
                        key={`placeholder-${index}`}
                        className="flex min-h-[72px] items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-sm font-semibold text-slate-400"
                      >
                        軌道位置 {index + 1}
                      </div>
                    ))}
                </div>
              </SortableContext>
            </TrackLane>

            <TrackLane id={BANK_ID} title="待修復軌道庫" description="拖曳單字方塊，或直接點擊送上句子軌道。">
              <SortableContext items={bankIds} strategy={rectSortingStrategy}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {bankBlocks.map((block) => (
                    <TrackBlock key={block.id} block={block} onClick={() => placeByClick(block.id)} />
                  ))}
                </div>
              </SortableContext>
            </TrackLane>
          </div>
        </DndContext>
      </section>

      <aside className="space-y-6">
        <section className="rounded-[2rem] bg-slate-900 p-6 text-white shadow-xl">
          <h2 className="text-2xl font-black">任務控制台</h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">先把所有方塊放好，再檢查答案。拖曳不方便時也可以直接點擊方塊移動。</p>

          <div className="mt-6 grid gap-3">
            <button
              type="button"
              onClick={checkAnswer}
              disabled={timeRemaining === 0}
              className="rounded-2xl bg-yellow-300 px-4 py-3 text-sm font-black text-yellow-950 transition hover:bg-yellow-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              檢查答案
            </button>
            <button
              type="button"
              onClick={() => setHintMessage(generateHint(question, placedBlocks, 'next'))}
              disabled={isSolved || timeRemaining === 0}
              className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-bold transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              顯示下一個提示
            </button>
            <button
              type="button"
              onClick={resetBoard}
              className="rounded-2xl border border-white/20 px-4 py-3 text-sm font-bold transition hover:bg-white/10"
            >
              重新開始
            </button>
          </div>

          {feedback && (
            <div className={clsx('mt-4 rounded-2xl px-4 py-3 text-sm font-semibold', isSolved ? 'bg-emerald-400/20 text-emerald-100' : 'bg-white/10 text-slate-100')}>
              {feedback}
            </div>
          )}

          {hintMessage && (
            <div className="mt-4 rounded-2xl bg-sky-400/20 px-4 py-3 text-sm font-semibold text-sky-100">
              {hintMessage}
            </div>
          )}

          {timeRemaining === 0 && !isSolved && (
            <div className="mt-4 rounded-2xl bg-rose-400/20 px-4 py-3 text-sm font-semibold text-rose-100">
              時間到，雲霄飛車暫停出發。按「重新開始」再挑戰一次。
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-[2rem] bg-white/85 p-6 shadow-xl backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-black text-slate-900">過場動畫</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">Preview</span>
          </div>

          <div className="relative h-56 rounded-[1.75rem] bg-[linear-gradient(180deg,_#bae6fd_0%,_#dbeafe_55%,_#fef08a_100%)] p-5">
            <div className="absolute inset-x-5 bottom-10 h-3 rounded-full bg-slate-700" />
            <div className="absolute inset-x-8 bottom-11 h-1 rounded-full bg-slate-400" />

            {isSolved ? (
              <>
                {[0, 1, 2, 3].map((coin) => (
                  <motion.div
                    key={coin}
                    initial={{ y: 0, opacity: 0.35 }}
                    animate={{ y: [-6, -24, -6], opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.6, repeat: Infinity, delay: coin * 0.18 }}
                    className="absolute bottom-20 text-3xl"
                    style={{ left: `${20 + coin * 16}%` }}
                  >
                    🪙
                  </motion.div>
                ))}

                <motion.div
                  initial={{ x: '-15%' }}
                  animate={{ x: '115%' }}
                  transition={{ duration: 2.8, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.5 }}
                  className="absolute bottom-6 text-5xl"
                >
                  🎢
                </motion.div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-slate-700">
                <div className="text-5xl">🎢</div>
                <p className="max-w-xs text-sm leading-7">
                  拼好正確句子後，雲霄飛車就會衝過軌道並收集金幣。
                </p>
              </div>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
