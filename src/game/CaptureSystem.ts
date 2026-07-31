import { CellType } from '../core/Types';
import type { Board } from './Board';

export class CaptureSystem {
  public capture(board: Board, trail: Array<[number, number]>, enemyPositions: Array<[number, number]>): number {
    const size = board.columns * board.rows;
    const unsafe = new Uint8Array(size);
    const queue = new Int32Array(size);
    let head = 0;
    let tail = 0;

    for (const [x, y] of enemyPositions) {
      const ix = Math.max(1, Math.min(board.columns - 2, Math.floor(x)));
      const iy = Math.max(1, Math.min(board.rows - 2, Math.floor(y)));
      const index = iy * board.columns + ix;
      if (board.getCell(ix, iy) === CellType.Empty && unsafe[index] === 0) {
        unsafe[index] = 1;
        queue[tail++] = index;
      }
    }

    while (head < tail) {
      const index = queue[head++];
      const x = index % board.columns;
      const y = Math.floor(index / board.columns);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 1 || nx >= board.columns - 1 || ny < 1 || ny >= board.rows - 1) continue;
        const cell = board.getCell(nx, ny);
        if (cell !== CellType.Empty) continue;
        const nextIndex = ny * board.columns + nx;
        if (unsafe[nextIndex] === 0) {
          unsafe[nextIndex] = 1;
          queue[tail++] = nextIndex;
        }
      }
    }

    let captured = 0;
    for (let y = 1; y < board.rows - 1; y += 1) {
      for (let x = 1; x < board.columns - 1; x += 1) {
        const cell = board.getCell(x, y);
        if (cell === CellType.Empty && unsafe[y * board.columns + x] === 0) {
          board.setCell(x, y, CellType.Captured);
          captured += 1;
        }
      }
    }

    for (const [x, y] of trail) {
      if (board.getCell(x, y) === CellType.Trail) {
        board.setCell(x, y, CellType.Captured);
        captured += 1;
      }
    }

    return captured;
  }
}
