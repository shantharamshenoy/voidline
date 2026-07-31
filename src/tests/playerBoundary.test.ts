import { describe, expect, it } from 'vitest';
import { Board } from '../game/Board';
import { Player } from '../game/Player';

describe('Player board boundaries', () => {
  it.each([
    [0, 0, -1, 0], [9, 0, 1, 0], [0, 0, 0, -1], [0, 9, 0, 1]
  ])('rejects movement beyond (%i,%i)', (x, y, dx, dy) => {
    const board = new Board(10, 10); const player = new Player(board);
    player.state.x = x; player.state.y = y; player.move(dx, dy, board);
    expect([player.state.x, player.state.y]).toEqual([x, y]);
    expect(board.isInside(player.state.x, player.state.y)).toBe(true);
  });

  it('can move along every outer edge', () => {
    const board = new Board(10, 10); const player = new Player(board);
    player.state.x = 0; player.state.y = 0;
    for (let i = 0; i < 9; i += 1) player.move(1, 0, board);
    for (let i = 0; i < 9; i += 1) player.move(0, 1, board);
    for (let i = 0; i < 9; i += 1) player.move(-1, 0, board);
    for (let i = 0; i < 9; i += 1) player.move(0, -1, board);
    expect([player.state.x, player.state.y]).toEqual([0, 0]);
  });
});
