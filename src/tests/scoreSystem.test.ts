import { describe, expect, it } from 'vitest';
import { ScoreSystem } from '../game/ScoreSystem';

describe('ScoreSystem', () => {
  it('calculates base score and multiplier', () => {
    const score = new ScoreSystem();
    const earned = score.addCapture(20, 10, 20, 10, 2);
    expect(earned).toBeGreaterThan(0);
    expect(score.score).toBeGreaterThan(0);
  });

  it('awards level completion bonus', () => {
    const score = new ScoreSystem();
    const earned = score.completeLevel(3);
    expect(earned).toBe(3000);
  });
});
