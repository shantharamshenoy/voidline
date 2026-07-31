import { describe, expect, it } from 'vitest';
import { Board } from '../game/Board';
import { CellType, EnemyBehavior } from '../core/Types';
import { CollisionSystem } from '../game/CollisionSystem';

describe('Collision basics', () => {
  it('detects border walls', () => {
    const board = new Board(10, 10);
    expect(board.getCell(0, 0)).toBe(CellType.Border);
    expect(board.getCell(5, 5)).toBe(CellType.Empty);
  });

  it('prevents a fast circle tunnelling through a one-cell trail', () => {
    const board = new Board(12, 10);
    board.setCell(6, 5, CellType.Trail);
    const hit = new CollisionSystem().sweepBoard(board, 3, 5.5, 9, 5.5, 0.35);
    expect(hit.hit).toBe(true);
    expect(hit.cell).toBe(CellType.Trail);
  });

  it('resolves enemy collisions only when enabled', () => {
    const collision = new CollisionSystem();
    const a = { id: 'a', x: 4, y: 4, velocityX: 1, velocityY: 0, radius: 1, speedMultiplier: 1, behavior: EnemyBehavior.Standard };
    const b = { id: 'b', x: 5.5, y: 4, velocityX: -1, velocityY: 0, radius: 1, speedMultiplier: 1, behavior: EnemyBehavior.Standard };
    collision.resolveEnemyCollisions([a, b], false);
    expect(a.velocityX).toBe(1);
    collision.resolveEnemyCollisions([a, b], true);
    expect(a.velocityX).toBeLessThan(0);
  });
});
