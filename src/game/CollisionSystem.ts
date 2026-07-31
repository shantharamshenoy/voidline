import { CellType, type Enemy } from '../core/Types';
import type { Board } from './Board';

export interface SweepResult { hit: boolean; cell: CellType; x: number; y: number }

export class CollisionSystem {
  public sweepBoard(board: Board, fromX: number, fromY: number, toX: number, toY: number, radius: number): SweepResult {
    const distance = Math.hypot(toX - fromX, toY - fromY);
    const steps = Math.max(1, Math.ceil(distance / Math.max(0.2, radius * 0.5)));
    for (let step = 1; step <= steps; step += 1) {
      const x = fromX + ((toX - fromX) * step) / steps;
      const y = fromY + ((toY - fromY) * step) / steps;
      const minX = Math.floor(x - radius), maxX = Math.floor(x + radius);
      const minY = Math.floor(y - radius), maxY = Math.floor(y + radius);
      for (let cy = minY; cy <= maxY; cy += 1) for (let cx = minX; cx <= maxX; cx += 1) {
        const cell = board.getCell(cx, cy);
        if (cell !== CellType.Empty) return { hit: true, cell, x, y };
      }
    }
    return { hit: false, cell: CellType.Empty, x: toX, y: toY };
  }

  public resolveEnemyCollisions(enemies: Enemy[], enabled: boolean): void {
    if (!enabled) return;
    for (let i = 0; i < enemies.length; i += 1) for (let j = i + 1; j < enemies.length; j += 1) {
      const a = enemies[i], b = enemies[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy >= (a.radius + b.radius) ** 2) continue;
      const distance = Math.hypot(dx, dy) || 1;
      const nx = dx / distance, ny = dy / distance;
      const relative = (a.velocityX - b.velocityX) * nx + (a.velocityY - b.velocityY) * ny;
      if (relative <= 0) continue;
      a.velocityX -= relative * nx; a.velocityY -= relative * ny;
      b.velocityX += relative * nx; b.velocityY += relative * ny;
    }
  }
}
