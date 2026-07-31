import { CellType, type PlayerState } from '../core/Types';
import type { Board } from './Board';

export class Player {
  public state: PlayerState;
  private readonly board: Board;

  constructor(board: Board) {
    this.board = board;
    this.state = board.getPlayerStartState();
  }

  public move(dx: number, dy: number, board: Board): void {
    const nextX = this.state.x + dx;
    const nextY = this.state.y + dy;
    if (!board.isInside(nextX, nextY)) return;
    const targetCell = board.getCell(nextX, nextY);
    if (targetCell === CellType.Trail) {
      this.state.alive = false;
      return;
    }
    if (targetCell === CellType.Border || targetCell === CellType.Captured) {
      this.state.x = nextX;
      this.state.y = nextY;
      this.state.directionX = dx;
      this.state.directionY = dy;
      return;
    }

    if (targetCell === CellType.Empty) {
      if (this.state.trail.length === 0) {
        this.state.isDrawing = true;
      }
      this.state.trail.push([nextX, nextY]);
      board.setCell(nextX, nextY, CellType.Trail);
      this.state.x = nextX;
      this.state.y = nextY;
      this.state.directionX = dx;
      this.state.directionY = dy;
    }
  }

  public completeTrail(): void {
    this.state.trail = [];
    this.state.isDrawing = false;
    this.setLastSafePosition(this.state.x, this.state.y);
  }

  public cancelTrail(): void {
    this.state.trail = [];
    this.state.isDrawing = false;
  }

  public setLastSafePosition(x: number, y: number): void {
    this.state.lastSafePosition = { x, y };
  }

  public reset(board: Board): void {
    this.state = board.getPlayerStartState();
  }
}
