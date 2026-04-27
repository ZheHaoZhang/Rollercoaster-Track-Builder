'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { TrackBlock as TrackBlockType } from '@/types/game';

interface TrackBlockProps {
  block: TrackBlockType;
  isDragging?: boolean;
  isInDropZone?: boolean;
  onClick?: () => void;
}

export const TrackBlock: React.FC<TrackBlockProps> = ({ 
  block, 
  isDragging = false,
  isInDropZone = false,
  onClick 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({ 
    id: block.id,
    data: {
      type: 'TRACK_BLOCK',
      word: block.word,
      isTargetWord: block.isTargetWord,
    }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isCurrentlyDragging = isDragging || sortableIsDragging;

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={clsx(
        'relative cursor-grab active:cursor-grabbing select-none',
        'touch-manipulation', // 改善移動端體驗
        isCurrentlyDragging && 'z-50' // 拖曳時置頂
      )}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ 
        scale: isCurrentlyDragging ? 1.1 : 1, 
        opacity: 1,
        y: isCurrentlyDragging ? -5 : 0
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ 
        type: "spring", 
        stiffness: 300, 
        damping: 30 
      }}
    >
      {/* 軌道方塊主體 */}
      <div className={clsx(
        'px-4 py-3 rounded-lg border-2 shadow-lg',
        'flex items-center justify-center min-w-[80px] min-h-[60px]',
        'font-bold text-lg transition-all duration-200',
        
        // 普通軌道樣式
        !block.isTargetWord && [
          'bg-gradient-to-b from-gray-200 to-gray-400',
          'border-gray-500 text-gray-800',
          'hover:from-gray-300 hover:to-gray-500'
        ],
        
        // 黃金軌道樣式（目標單字）
        block.isTargetWord && [
          'bg-gradient-to-b from-yellow-300 via-yellow-400 to-yellow-600',
          'border-yellow-600 text-yellow-900',
          'shadow-yellow-400/50',
          'hover:from-yellow-400 hover:to-yellow-700',
          // 發光效果
          'shadow-[0_0_20px_rgba(251,191,36,0.6)]',
          'animate-pulse'
        ],
        
        // 拖曳狀態
        isCurrentlyDragging && [
          'rotate-3 shadow-2xl',
          block.isTargetWord 
            ? 'shadow-yellow-400/80' 
            : 'shadow-gray-500/50'
        ],
        
        // 放置狀態
        isInDropZone && block.isCorrect && [
          'border-green-500 bg-gradient-to-b from-green-200 to-green-400'
        ],
        
        isInDropZone && block.isCorrect === false && [
          'border-red-500 bg-gradient-to-b from-red-200 to-red-400',
          'animate-shake' // 需要在CSS中定義搖擺動畫
        ]
      )}>
        
        {/* 軌道紋理效果 */}
        <div className="absolute inset-0 rounded-lg opacity-30">
          <div className="h-full w-full bg-gradient-to-r from-transparent via-white to-transparent rounded-lg" />
        </div>
        
        {/* 單字文本 */}
        <span className="relative z-10 font-extrabold tracking-wide">
          {block.word}
        </span>
        
        {/* 目標單字的額外特效 */}
        {block.isTargetWord && (
          <>
            {/* 閃爍光點 */}
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-300 rounded-full animate-ping" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full" />
            
            {/* 邊框發光 */}
            <div className="absolute inset-0 rounded-lg border-2 border-yellow-400 opacity-60 animate-pulse" />
          </>
        )}
        
        {/* 正確放置的檢查標記 */}
        {isInDropZone && block.isCorrect && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </motion.div>
        )}
        
        {/* 錯誤放置的X標記 */}
        {isInDropZone && block.isCorrect === false && (
          <motion.div
            initial={{ scale: 0, rotate: 180 }}
            animate={{ scale: 1, rotate: 0 }}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center"
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};