'use client';

import { Question, TrackBlock } from '@/types/game';

/**
 * 遊戲邏輯工具函數
 */

/**
 * 將題目轉換為軌道方塊
 */
export function createTrackBlocks(question: Question): TrackBlock[] {
  return question.shuffledBlocks.map((word, index) => ({
    id: `block-${question.id}-${index}`,
    word,
    isTargetWord: question.targetWords.includes(word),
    position: -1, // -1 表示未放置
    isPlaced: false
  }));
}

/**
 * 驗證用戶答案是否正確
 */
export function validateAnswer(placedBlocks: TrackBlock[], correctOrder: string[]): boolean {
  if (placedBlocks.length !== correctOrder.length) {
    return false;
  }

  const userAnswer = placedBlocks
    .sort((a, b) => a.position - b.position)
    .map(block => block.word);

  return JSON.stringify(userAnswer) === JSON.stringify(correctOrder);
}

/**
 * 計算分數
 */
export function calculateScore(params: {
  isCorrect: boolean;
  timeUsed: number;
  timeLimit: number;
  targetWordCount: number;
  mistakes: number;
  difficulty: 'easy' | 'medium' | 'hard';
}): number {
  const { isCorrect, timeUsed, timeLimit, targetWordCount, mistakes, difficulty } = params;
  
  if (!isCorrect) return 0;

  // 基礎分數
  const baseScores = {
    easy: 100,
    medium: 150,
    hard: 200
  };
  
  let score = baseScores[difficulty];

  // 目標單字獎勵
  score += targetWordCount * 50;

  // 時間獎勵 (剩餘時間的 2 倍)
  const timeBonus = Math.max(0, timeLimit - timeUsed) * 2;
  score += timeBonus;

  // 零錯誤獎勵
  if (mistakes === 0) {
    score += 200;
  }

  // 速度獎勵 (30秒內完成)
  if (timeUsed <= 30) {
    score += 300;
  }

  return Math.round(score);
}

/**
 * 生成提示
 */
export function generateHint(
  question: Question, 
  placedBlocks: TrackBlock[],
  hintType: 'next' | 'grammar' | 'meaning'
): string {
  switch (hintType) {
    case 'next':
      const nextPosition = placedBlocks.length;
      if (nextPosition < question.correctOrder.length) {
        const nextWord = question.correctOrder[nextPosition];
        return `下一個位置應該是：「${nextWord}」`;
      }
      return '句子已經完成了！';
      
    case 'grammar':
      return question.hints?.grammar || '這是一個基本的英文句子結構。';
      
    case 'meaning':
      return question.hints?.meaning || '請嘗試理解句子的整體含義。';
      
    default:
      return '繼續努力！';
  }
}

/**
 * 隨機打亂數組
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 格式化時間顯示
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 獲取難度級別的顏色
 */
export function getDifficultyColor(difficulty: 'easy' | 'medium' | 'hard'): string {
  const colors = {
    easy: 'text-green-600',
    medium: 'text-yellow-600',
    hard: 'text-red-600'
  };
  return colors[difficulty];
}

/**
 * 獲取難度級別的中文名稱
 */
export function getDifficultyLabel(difficulty: 'easy' | 'medium' | 'hard'): string {
  const labels = {
    easy: '簡單',
    medium: '中等',
    hard: '困難'
  };
  return labels[difficulty];
}

/**
 * 判斷是否為移動設備
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

/**
 * 防抖函數
 */
export function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * 節流函數
 */
export function throttle<T extends (...args: unknown[]) => void>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}
