import { CellType, EnemyBehavior, type Enemy, type EnemySpawnConfig } from '../core/Types';
import { Random } from '../core/Random';
import type { Board } from './Board';
import { CollisionSystem } from './CollisionSystem';

export const MIN_ENEMY_SEPARATION = 18;
export const MIN_ENEMY_BORDER_DISTANCE = 8;

export function createInitialEnemyPositions(columns: number, rows: number, count: number): Array<[number, number]> {
  const margin = MIN_ENEMY_BORDER_DISTANCE;
  const candidates: Array<[number, number]> = [
    [.18, .22], [.5, .72], [.82, .22], [.18, .72], [.82, .72], [.5, .32],
    [.32, .5], [.68, .5], [.32, .82], [.68, .82], [.32, .18], [.68, .18], [.5, .88], [.12, .48], [.88, .48]
  ].map(([nx, ny]) => [Math.max(margin, Math.min(columns - 1 - margin, Math.round(nx * (columns - 1)))), Math.max(margin, Math.min(rows - 1 - margin, Math.round(ny * (rows - 1))))]);
  return candidates.slice(0, count);
}

export class EnemySystem {
  public readonly enemies: Enemy[] = [];
  private readonly collision = new CollisionSystem();
  private random = new Random(0xC0FFEE);
  private enemyCollisionEnabled = false;
  constructor(private readonly board: Board) {}

  public configure(spawns: EnemySpawnConfig[], collisionEnabled = false): void {
    this.enemies.length = 0; this.enemyCollisionEnabled = collisionEnabled; this.random = new Random(0xC0FFEE);
    const positions = createInitialEnemyPositions(this.board.columns, this.board.rows, spawns.reduce((sum, spawn) => sum + spawn.count, 0));
    let index = 0;
    for (const spawn of spawns) for (let count = 0; count < spawn.count; count += 1) {
      const angle = this.random.next() * Math.PI * 2;
      const [x, y] = positions[index];
      this.enemies.push({ id: `enemy-${index}`, x, y, velocityX: Math.cos(angle) * spawn.speed, velocityY: Math.sin(angle) * spawn.speed, radius: spawn.radius, speedMultiplier: 1, behavior: spawn.behavior });
      index += 1;
    }
  }

  public reset(): void { this.configure([{ behavior: EnemyBehavior.Standard, count: 1, speed: 0.75, radius: 1.4 }]); }

  public update(delta: number, speedScale = 1): CellType | null {
    let dangerousHit: CellType | null = null;
    for (const enemy of this.enemies) {
      if (enemy.behavior === EnemyBehavior.Erratic && this.random.next() < delta * 0.35) {
        const turn = (this.random.next() - 0.5) * 0.65;
        const cos = Math.cos(turn), sin = Math.sin(turn), vx = enemy.velocityX, vy = enemy.velocityY;
        enemy.velocityX = vx * cos - vy * sin; enemy.velocityY = vx * sin + vy * cos;
      }
      const multiplier = enemy.behavior === EnemyBehavior.Fast ? 1.25 : enemy.behavior === EnemyBehavior.Heavy ? 0.85 : 1;
      const nextX = enemy.x + enemy.velocityX * multiplier * speedScale * delta * 7;
      const nextY = enemy.y + enemy.velocityY * multiplier * speedScale * delta * 7;
      const sweep = this.collision.sweepBoard(this.board, enemy.x, enemy.y, nextX, nextY, enemy.radius * 0.35);
      if (!sweep.hit) { enemy.x = nextX; enemy.y = nextY; continue; }
      if (sweep.cell === CellType.Trail) dangerousHit = CellType.Trail;
      const hitX = this.collision.sweepBoard(this.board, enemy.x, enemy.y, nextX, enemy.y, enemy.radius * 0.35).hit;
      const hitY = this.collision.sweepBoard(this.board, enemy.x, enemy.y, enemy.x, nextY, enemy.radius * 0.35).hit;
      if (hitX) enemy.velocityX *= -1;
      if (hitY) enemy.velocityY *= -1;
      if (!hitX && !hitY) { enemy.velocityX *= -1; enemy.velocityY *= -1; }
    }
    this.collision.resolveEnemyCollisions(this.enemies, this.enemyCollisionEnabled);
    return dangerousHit;
  }
}
