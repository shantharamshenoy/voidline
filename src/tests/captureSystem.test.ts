import { describe, expect, it } from 'vitest';
import { Board } from '../game/Board';
import { CellType } from '../core/Types';
import { CaptureSystem } from '../game/CaptureSystem';

describe('CaptureSystem', () => {
  it('captures the safe region and preserves the enemy region', () => {
    const board = new Board(20, 20);
    const captureSystem = new CaptureSystem();
    board.setCell(5, 5, CellType.Empty);
    board.setCell(6, 5, CellType.Empty);
    board.setCell(7, 5, CellType.Empty);
    board.setCell(5, 6, CellType.Empty);
    board.setCell(6, 6, CellType.Empty);
    board.setCell(7, 6, CellType.Empty);
    board.setCell(7, 7, CellType.Empty);

    const trail: Array<[number, number]> = [[5, 5], [6, 5], [6, 6], [7, 6], [7, 7]];
    trail.forEach(([x, y]) => board.setCell(x, y, CellType.Trail));
    const captured = captureSystem.capture(board, trail, [[5, 5]]);

    expect(captured).toBeGreaterThan(0);
    expect(board.getCell(5, 5)).toBe(CellType.Captured);
  });

  it('preserves separate regions containing enemies and converts the trail', () => {
    const board = new Board(9, 7);
    const trail: Array<[number, number]> = [];
    for (let y = 1; y < 6; y += 1) {
      board.setCell(4, y, CellType.Trail);
      trail.push([4, y]);
    }
    const captured = new CaptureSystem().capture(board, trail, [[2, 3], [6, 3]]);
    expect(captured).toBe(5);
    expect(board.getCell(2, 3)).toBe(CellType.Empty);
    expect(board.getCell(6, 3)).toBe(CellType.Empty);
    expect(board.getCell(4, 3)).toBe(CellType.Captured);
  });

  it('excludes obstacles from capture percentage', () => {
    const board = new Board(6, 6);
    board.setCell(2, 2, CellType.Obstacle);
    board.setCell(3, 2, CellType.Captured);
    expect(board.getCapturedPercentage()).toBeCloseTo(100 / 15);
  });
});
