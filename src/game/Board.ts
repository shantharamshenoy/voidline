import { CellType, type PlayerState } from '../core/Types';

export const BOARD_COLUMNS = 100;
export const BOARD_ROWS = 70;

export class Board {
  public readonly columns: number;
  public readonly rows: number;
  public readonly cells: Uint8Array;

  constructor(columns = BOARD_COLUMNS, rows = BOARD_ROWS) {
    this.columns = columns;
    this.rows = rows;
    this.cells = new Uint8Array(columns * rows);
    this.initializeBorder();
  }

  private initializeBorder(): void {
    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.columns; x += 1) {
        if (x === 0 || y === 0 || x === this.columns - 1 || y === this.rows - 1) {
          this.setCell(x, y, CellType.Border);
        } else {
          this.setCell(x, y, CellType.Empty);
        }
      }
    }
  }

  public setCell(x: number, y: number, value: CellType): void {
    if (!this.isInside(x, y)) return;
    this.cells[y * this.columns + x] = value;
  }

  public getCell(x: number, y: number): CellType {
    if (!this.isInside(x, y)) return CellType.Border;
    return this.cells[y * this.columns + x] as CellType;
  }

  public getCapturedPercentage(): number {
    let captured = 0;
    let capturable = 0;
    for (let y = 1; y < this.rows - 1; y += 1) {
      for (let x = 1; x < this.columns - 1; x += 1) {
        const cell = this.getCell(x, y);
        if (cell !== CellType.Obstacle) {
          capturable += 1;
          if (cell === CellType.Captured) captured += 1;
        }
      }
    }
    return capturable === 0 ? 0 : (captured / capturable) * 100;
  }

  public isInside(x: number, y: number): boolean {
    return x >= 0 && x < this.columns && y >= 0 && y < this.rows;
  }

  public clearTrail(): void {
    for (let i = 0; i < this.cells.length; i += 1) {
      if (this.cells[i] === CellType.Trail) this.cells[i] = CellType.Empty;
    }
  }

  public applyObstacles(obstacles: Array<{ x: number; y: number; width: number; height: number }>): void {
    for (const obstacle of obstacles) {
      for (let y = obstacle.y; y < obstacle.y + obstacle.height; y += 1) {
        for (let x = obstacle.x; x < obstacle.x + obstacle.width; x += 1) this.setCell(x, y, CellType.Obstacle);
      }
    }
  }

  public reset(): void {
    this.initializeBorder();
  }

  public getSafeSpawnPosition(): [number, number] {
    const x = Math.floor(this.columns / 2);
    const y = 0;
    return [x, y];
  }

  public getPlayerStartState(): PlayerState {
    const [x, y] = this.getSafeSpawnPosition();
    return {
      x,
      y,
      directionX: 0,
      directionY: 0,
      trail: [],
      alive: true,
      isDrawing: false,
      lastSafePosition: { x, y }
    };
  }
}
