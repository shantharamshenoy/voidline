import { describe, expect, it } from 'vitest';
import { CellType } from '../core/Types';
import { Board } from '../game/Board';
import { CaptureSystem } from '../game/CaptureSystem';
import { Player } from '../game/Player';

describe('Trail completion cleanup', () => {
  it.each([CellType.Border, CellType.Captured])('clears drawing state after reconnecting to safe cell %s', (safeType) => {
    const board = new Board(8, 8); const player = new Player(board);
    player.state.x = 3; player.state.y = 3; player.state.trail = [[3, 3]]; player.state.isDrawing = true;
    board.setCell(3, 3, CellType.Trail); board.setCell(3, 4, safeType);
    new CaptureSystem().capture(board, player.state.trail, [[5, 5]]);
    player.state.x = 3; player.state.y = 4; player.completeTrail();
    expect(player.state.isDrawing).toBe(false);
    expect(player.state.trail).toEqual([]);
    expect(player.state.lastSafePosition).toEqual({ x: 3, y: 4 });
    player.move(1, 0, board);
    expect(board.isInside(player.state.x, player.state.y)).toBe(true);
  });
});
