import { describe, expect, it } from 'vitest';
import { Board } from '../game/Board';
import { createInitialEnemyPositions, MIN_ENEMY_BORDER_DISTANCE, MIN_ENEMY_SEPARATION } from '../game/Enemy';
import { getCapturePressureMultiplier } from '../game/GameLifecycle';
import { getLevel } from '../game/levels/levels';

describe('Opening difficulty', () => {
  it('uses the rebalanced targets and enemy counts', () => {
    expect(getLevel(1).captureTarget).toBe(72); expect(getLevel(9).captureTarget).toBe(78);
    expect(getLevel(10).enemies.reduce((sum, enemy) => sum + enemy.count, 0)).toBe(6);
  });
  it('places early enemies deterministically, away from borders and each other', () => {
    const positions = createInitialEnemyPositions(100, 70, 6); expect(positions).toEqual(createInitialEnemyPositions(100, 70, 6));
    for (const [x, y] of positions) expect(Math.min(x, y, 99 - x, 69 - y)).toBeGreaterThanOrEqual(MIN_ENEMY_BORDER_DISTANCE);
    for (let i = 0; i < positions.length; i += 1) for (let j = i + 1; j < positions.length; j += 1) expect(Math.hypot(positions[i][0] - positions[j][0], positions[i][1] - positions[j][1])).toBeGreaterThanOrEqual(MIN_ENEMY_SEPARATION);
  });
  it.each([[0, 1], [25, 1.03], [50, 1.06], [75, 1.1]])('applies capture pressure at %i%%', (percentage, multiplier) => expect(getCapturePressureMultiplier(percentage)).toBe(multiplier));
  it('does not count the initial border as captured progress', () => expect(new Board(10, 10).getCapturedPercentage()).toBe(0));
});
