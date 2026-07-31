import { GameState } from '../core/Types';
import { getLevel, getLevels, getNextLevel } from './levels/levels';
import { TOTAL_LEVELS } from './levels/levelGenerator';

export const NEXT_LEVEL_ACTION_LABEL = 'Next Level';

export interface LevelCompleteViewModel {
  completedLevel: number; completedLevelName: string; nextLevel: number | null; nextLevelName: string | null;
  levelScore: number; totalScore: number; capturedPercentage: number; captureTarget: number;
  completionTimeSeconds: number; parTimeSeconds: number; livesRemaining: number;
  largestCapturePercentage: number; comboPeak: number; isFinalLevel: boolean;
}

export function createLevelCompleteViewModel(input: Omit<LevelCompleteViewModel, 'completedLevelName' | 'nextLevel' | 'nextLevelName' | 'captureTarget' | 'parTimeSeconds' | 'isFinalLevel'>): LevelCompleteViewModel {
  const completed = getLevel(input.completedLevel);
  const isFinalLevel = input.completedLevel === getLevels().length;
  const next = isFinalLevel ? null : getNextLevel(input.completedLevel);
  return { ...input, completedLevelName: completed.name, nextLevel: next?.level ?? null, nextLevelName: next?.name ?? null, captureTarget: completed.captureTarget, parTimeSeconds: completed.parTimeSeconds, isFinalLevel };
}

export function stateAfterLifeLost(livesBefore: number): { lives: number; state: GameState } {
  const lives = Math.max(0, livesBefore - 1);
  return { lives, state: lives === 0 ? GameState.GameOver : GameState.LifeLost };
}

export function hasReachedCaptureTarget(capturedPercentage: number, targetPercentage: number): boolean {
  return capturedPercentage >= targetPercentage;
}

export function canResumeFromLifeLost(current: GameState): boolean {
  return current === GameState.LifeLost;
}

export function getCapturePressureMultiplier(capturedPercentage: number): number {
  if (capturedPercentage >= 75) return 1.1;
  if (capturedPercentage >= 50) return 1.06;
  if (capturedPercentage >= 25) return 1.03;
  return 1;
}

export function highestUnlockedAfterCompletion(completedLevel: number, currentHighest: number, totalLevels = TOTAL_LEVELS): number {
  return completedLevel < totalLevels ? Math.max(currentHighest, completedLevel + 1) : Math.max(currentHighest, totalLevels);
}
