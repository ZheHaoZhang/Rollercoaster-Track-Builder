// 遊戲相關類型定義
export interface Question {
  id: string;
  level: number;
  originalSentence: string;
  targetWords: string[];
  shuffledBlocks: string[];
  correctOrder: string[];
  hints?: {
    grammar: string;
    meaning: string;
  };
  metadata: {
    category: string;
    difficulty: 'easy' | 'medium' | 'hard';
    estimatedTime: number;
    tags: string[];
  };
}

export interface QuestionSet {
  id: string;
  title: string;
  description: string;
  version: string;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
}

export interface TrackBlock {
  id: string;
  word: string;
  isTargetWord: boolean;
  position: number;
  isPlaced: boolean;
  isCorrect?: boolean;
}

export interface GameState {
  currentQuestion: Question | null;
  trackBlocks: TrackBlock[];
  placedBlocks: TrackBlock[];
  score: number;
  level: number;
  isComplete: boolean;
  isAnimating: boolean;
  timeRemaining: number;
  mistakes: number;
  hints: number;
}

export interface GameProgress {
  questionsAnswered: number;
  correctAnswers: number;
  totalScore: number;
  averageTime: number;
  streakCount: number;
  bestStreak: number;
}

export interface AnimationState {
  rollercoasterRunning: boolean;
  blocksConnecting: boolean;
  coinCollecting: boolean;
  explosionEffect: boolean;
}

// 拖曳系統相關類型
export interface DragItem {
  id: string;
  type: 'TRACK_BLOCK';
  word: string;
  isTargetWord: boolean;
}

export interface DropZone {
  id: string;
  position: number;
  accepts: string[];
  isOccupied: boolean;
}

// 遊戲配置
export interface GameConfig {
  timeLimit: number; // 秒數
  maxMistakes: number;
  hintsPerLevel: number;
  scoreMultipliers: {
    correct: number;
    targetWord: number;
    timeBonus: number;
    noMistakes: number;
  };
}