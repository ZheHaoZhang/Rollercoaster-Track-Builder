'use client';

import { create } from 'zustand';
import { GameState, Question, TrackBlock, GameConfig } from '@/types/game';

interface GameStore extends GameState {
  // 遊戲配置
  config: GameConfig;
  
  // 遊戲控制方法
  startGame: (question: Question) => void;
  resetGame: () => void;
  endGame: () => void;
  
  // 方塊操作
  placeBlock: (blockId: string, position: number) => void;
  removeBlock: (blockId: string) => void;
  moveBlock: (blockId: string, newPosition: number) => void;
  
  // 驗證與計分
  checkAnswer: () => boolean;
  calculateScore: (isCorrect: boolean, timeUsed: number) => number;
  
  // 時間管理
  decrementTime: () => void;
  addTimeBonus: (bonus: number) => void;
  
  // 提示系統
  useHint: () => string | null;
  
  // 動畫控制
  setAnimationState: (type: keyof GameState, value: boolean) => void;
}

const defaultConfig: GameConfig = {
  timeLimit: 120, // 2分鐘
  maxMistakes: 3,
  hintsPerLevel: 2,
  scoreMultipliers: {
    correct: 100,
    targetWord: 150, // 目標單字額外分數
    timeBonus: 2, // 每秒剩餘時間的分數
    noMistakes: 200 // 零失誤獎勵
  }
};

export const useGameStore = create<GameStore>((set, get) => ({
  // 初始狀態
  currentQuestion: null,
  trackBlocks: [],
  placedBlocks: [],
  score: 0,
  level: 1,
  isComplete: false,
  isAnimating: false,
  timeRemaining: defaultConfig.timeLimit,
  mistakes: 0,
  hints: defaultConfig.hintsPerLevel,
  config: defaultConfig,

  // 開始遊戲
  startGame: (question: Question) => {
    const shuffledBlocks: TrackBlock[] = question.shuffledBlocks.map((word, index) => ({
      id: `block-${index}`,
      word,
      isTargetWord: question.targetWords.includes(word),
      position: -1, // -1 表示未放置
      isPlaced: false
    }));

    set({
      currentQuestion: question,
      trackBlocks: shuffledBlocks,
      placedBlocks: [],
      score: get().score, // 保持累積分數
      isComplete: false,
      isAnimating: false,
      timeRemaining: get().config.timeLimit,
      mistakes: 0,
      hints: get().config.hintsPerLevel
    });
  },

  // 重置遊戲
  resetGame: () => {
    set({
      currentQuestion: null,
      trackBlocks: [],
      placedBlocks: [],
      score: 0,
      level: 1,
      isComplete: false,
      isAnimating: false,
      timeRemaining: defaultConfig.timeLimit,
      mistakes: 0,
      hints: defaultConfig.hintsPerLevel
    });
  },

  // 結束遊戲
  endGame: () => {
    set({ isComplete: true, isAnimating: true });
  },

  // 放置方塊
  placeBlock: (blockId: string, position: number) => {
    const { trackBlocks, placedBlocks } = get();
    
    // 尋找要放置的方塊
    const blockToPlace = trackBlocks.find(block => block.id === blockId) ||
                        placedBlocks.find(block => block.id === blockId);
    
    if (!blockToPlace) return;

    // 移除該位置的現有方塊
    const newPlacedBlocks = placedBlocks.filter(block => block.position !== position);
    
    // 更新方塊狀態
    const updatedBlock: TrackBlock = {
      ...blockToPlace,
      position,
      isPlaced: true
    };

    // 從可用方塊中移除（如果存在）
    const newTrackBlocks = trackBlocks.filter(block => block.id !== blockId);
    
    set({
      trackBlocks: newTrackBlocks,
      placedBlocks: [...newPlacedBlocks, updatedBlock].sort((a, b) => a.position - b.position)
    });
  },

  // 移除方塊
  removeBlock: (blockId: string) => {
    const { placedBlocks, trackBlocks } = get();
    
    const blockToRemove = placedBlocks.find(block => block.id === blockId);
    if (!blockToRemove) return;

    // 重置方塊狀態
    const resetBlock: TrackBlock = {
      ...blockToRemove,
      position: -1,
      isPlaced: false,
      isCorrect: undefined
    };

    set({
      placedBlocks: placedBlocks.filter(block => block.id !== blockId),
      trackBlocks: [...trackBlocks, resetBlock]
    });
  },

  // 移動方塊
  moveBlock: (blockId: string, newPosition: number) => {
    const { placedBlocks } = get();
    
    // 找到目標位置的方塊並交換
    const sourceBlock = placedBlocks.find(block => block.id === blockId);
    const targetBlock = placedBlocks.find(block => block.position === newPosition);
    
    if (!sourceBlock) return;
    
    const updatedBlocks = placedBlocks.map(block => {
      if (block.id === blockId) {
        return { ...block, position: newPosition };
      }
      if (targetBlock && block.id === targetBlock.id) {
        return { ...block, position: sourceBlock.position };
      }
      return block;
    });

    set({
      placedBlocks: updatedBlocks.sort((a, b) => a.position - b.position)
    });
  },

  // 檢查答案
  checkAnswer: () => {
    const { currentQuestion, placedBlocks } = get();
    
    if (!currentQuestion || placedBlocks.length !== currentQuestion.correctOrder.length) {
      return false;
    }

    const userAnswer = placedBlocks
      .sort((a, b) => a.position - b.position)
      .map(block => block.word);
    
    const isCorrect = JSON.stringify(userAnswer) === JSON.stringify(currentQuestion.correctOrder);
    
    // 更新每個方塊的正確性
    const updatedBlocks = placedBlocks.map((block, index) => ({
      ...block,
      isCorrect: block.word === currentQuestion.correctOrder[index]
    }));

    set({ placedBlocks: updatedBlocks });
    
    if (isCorrect) {
      const timeUsed = get().config.timeLimit - get().timeRemaining;
      const earnedScore = get().calculateScore(true, timeUsed);
      set(state => ({ 
        score: state.score + earnedScore,
        isComplete: true,
        isAnimating: true 
      }));
    } else {
      set(state => ({ mistakes: state.mistakes + 1 }));
      
      // 檢查是否遊戲結束
      if (get().mistakes >= get().config.maxMistakes) {
        get().endGame();
      }
    }

    return isCorrect;
  },

  // 計算分數
  calculateScore: (isCorrect: boolean, timeUsed: number) => {
    const { config, currentQuestion, mistakes } = get();
    
    if (!isCorrect || !currentQuestion) return 0;
    
    let score = config.scoreMultipliers.correct;
    
    // 目標單字獎勵
    const targetWordCount = currentQuestion.targetWords.length;
    score += targetWordCount * config.scoreMultipliers.targetWord;
    
    // 時間獎勵
    const timeBonus = Math.max(0, config.timeLimit - timeUsed) * config.scoreMultipliers.timeBonus;
    score += timeBonus;
    
    // 零失誤獎勵
    if (mistakes === 0) {
      score += config.scoreMultipliers.noMistakes;
    }
    
    return Math.round(score);
  },

  // 時間遞減
  decrementTime: () => {
    set(state => {
      const newTime = state.timeRemaining - 1;
      if (newTime <= 0) {
        return { timeRemaining: 0, isComplete: true };
      }
      return { timeRemaining: newTime };
    });
  },

  // 時間獎勵
  addTimeBonus: (bonus: number) => {
    set(state => ({
      timeRemaining: Math.min(state.timeRemaining + bonus, state.config.timeLimit)
    }));
  },

  // 使用提示
  useHint: () => {
    const { hints, currentQuestion, placedBlocks } = get();
    
    if (hints <= 0 || !currentQuestion) return null;
    
    // 提供下一個正確位置的提示
    const nextPosition = placedBlocks.length;
    const correctWord = currentQuestion.correctOrder[nextPosition];
    
    set(state => ({ hints: state.hints - 1 }));
    
    return `下一個位置應該放置：「${correctWord}」`;
  },

  // 動畫狀態控制
  setAnimationState: (type: keyof GameState, value: boolean) => {
    set({ [type]: value });
  }
}));