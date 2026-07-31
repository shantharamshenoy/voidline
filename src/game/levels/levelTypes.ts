import { EnemyBehavior, ExteriorEnemyBehavior, ObstacleType } from '../../core/Types';

export interface LevelConfig {
  level: number;
  name: string;
  captureTarget: number;
  parTimeSeconds: number;
  playerSpeed: number;
  enemyCollisionEnabled: boolean;
  enemies: EnemySpawnConfig[];
  obstacles: ObstacleConfig[];
  modifiers: string[];
  world: number;
  isTrial: boolean;
  enemyCap: number;
  exteriorEnemies: ExteriorEnemySpawnConfig[];
}

export interface EnemySpawnConfig {
  behavior: EnemyBehavior;
  count: number;
  speed: number;
  radius: number;
}

export interface ObstacleConfig {
  id?: string;
  type?: ObstacleType;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ExteriorEnemySpawnConfig { behavior: ExteriorEnemyBehavior; count: number; speed: number; }

export const createLevel = (config: LevelConfig): LevelConfig => config;

export const standardEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Standard,
  ...config
});

export const fastEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Fast,
  ...config
});

export const heavyEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Heavy,
  ...config
});

export const erraticEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Erratic,
  ...config
});

export const splitterEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Splitter,
  ...config
});

export const hunterEnemy = (config: Omit<EnemySpawnConfig, 'behavior'>): EnemySpawnConfig => ({
  behavior: EnemyBehavior.Hunter,
  ...config
});
