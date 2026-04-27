import rawSampleQuestions from '@/data/sampleQuestions.json';
import type { Question } from '@/types/game';

function isDifficulty(value: string): value is Question['metadata']['difficulty'] {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

export const sampleQuestions: Question[] = rawSampleQuestions.questions.map((question) => {
  if (!isDifficulty(question.metadata.difficulty)) {
    throw new Error(`Unsupported difficulty "${question.metadata.difficulty}" in sampleQuestions.json`);
  }

  return {
    ...question,
    metadata: {
      ...question.metadata,
      difficulty: question.metadata.difficulty,
    },
  };
});
