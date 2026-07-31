import { describe, expect, it } from 'vitest';
import { GameState } from '../core/Types';
import { canResumeFromLifeLost, hasReachedCaptureTarget, stateAfterLifeLost } from '../game/GameLifecycle';

describe('Game lifecycle', () => {
  it('enters LifeLost with lives remaining and GameOver at zero', () => {
    expect(stateAfterLifeLost(2)).toEqual({ lives: 1, state: GameState.LifeLost });
    expect(stateAfterLifeLost(1)).toEqual({ lives: 0, state: GameState.GameOver });
  });
  it('completes at or above, but not below, the target', () => {
    expect(hasReachedCaptureTarget(64.9, 65)).toBe(false);
    expect(hasReachedCaptureTarget(65, 65)).toBe(true);
    expect(hasReachedCaptureTarget(67, 65)).toBe(true);
  });
  it('does not resume terminal or menu states as life-loss recovery', () => {
    expect(canResumeFromLifeLost(GameState.LifeLost)).toBe(true);
    expect(canResumeFromLifeLost(GameState.GameOver)).toBe(false);
    expect(canResumeFromLifeLost(GameState.LevelComplete)).toBe(false);
    expect(canResumeFromLifeLost(GameState.MainMenu)).toBe(false);
  });
});
