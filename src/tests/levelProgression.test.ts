import { describe, expect, it } from 'vitest';
import { createLevelCompleteViewModel, highestUnlockedAfterCompletion, NEXT_LEVEL_ACTION_LABEL } from '../game/GameLifecycle';
import { getLevel, getNextLevel } from '../game/levels/levels';

const model = (completedLevel: number) => createLevelCompleteViewModel({ completedLevel, levelScore: 10, totalScore: 20, capturedPercentage: 70, completionTimeSeconds: 60, livesRemaining: 2, largestCapturePercentage: 12, comboPeak: 3 });

describe('Level completion model', () => {
  it('points Level 1 to Level 2 Open Space', () => { expect(model(1)).toMatchObject({ nextLevel: 2, nextLevelName: 'Open Space', isFinalLevel: false }); });
  it('labels the progression action Next Level', () => { expect(NEXT_LEVEL_ACTION_LABEL).toBe('Next Level'); });
  it('points Level 99 to Level 100', () => { expect(model(99)).toMatchObject({ nextLevel: 100, nextLevelName: 'Pressure Lines Trial' }); });
  it('marks Level 500 final with no successor', () => { expect(model(500)).toMatchObject({ nextLevel: null, nextLevelName: null, isFinalLevel: true }); });
  it.each([[1, 2], [8, 9], [9, 10], [10, 11], [99, 100], [100, 101], [499,500], [500,500]])('completion of %i unlocks %i', (completed, unlocked) => expect(highestUnlockedAfterCompletion(completed, 1)).toBe(unlocked));
  it('loads all levels with safe one-based lookup', () => { for (let level = 1; level <= 500; level += 1) expect(getLevel(level).level).toBe(level); expect(() => getLevel(0)).toThrow(/Invalid Voidline/); });
  it('loads Level 10 directly after Level 9', () => { expect(getNextLevel(9)).toMatchObject({ level: 10, name: 'First Trial' }); });
});
