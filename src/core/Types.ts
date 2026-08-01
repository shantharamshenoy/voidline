export enum CellType {
  Empty = 0,
  Captured = 1,
  Trail = 2,
  Border = 3,
  Obstacle = 4
}

export enum GameState {
  Boot,
  MainMenu,
  LevelSelect,
  Playing,
  Paused,
  LifeLost,
  LevelComplete,
  GameOver,
  Settings,
  HowToPlay,
  Statistics
}

export enum EnemyBehavior {
  Standard = 'standard',
  Fast = 'fast',
  Heavy = 'heavy',
  Erratic = 'erratic',
  Splitter = 'splitter',
  Hunter = 'hunter'
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  radius: number;
  speedMultiplier: number;
  behavior: EnemyBehavior;
}

export interface PlayerState {
  x: number;
  y: number;
  directionX: number;
  directionY: number;
  trail: Array<[number, number]>;
  alive: boolean;
  isDrawing: boolean;
  lastSafePosition: { x: number; y: number };
}

export enum GameMode { Campaign = 'campaign', Arcade = 'arcade', Practice = 'practice', DailyChallenge = 'daily-challenge' }
export enum ExteriorEnemyBehavior { Orbiter = 'orbiter', Patrol = 'patrol', Ricochet = 'ricochet', Seeker = 'seeker' }
export enum ObstacleType { SolidBlock = 'solid-block', Brick = 'brick', Pipe = 'pipe', Bumper = 'bumper', Gate = 'gate', HazardWall = 'hazard-wall', BreakableWall = 'breakable-wall', MovingBarrier = 'moving-barrier' }

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
  pauseMusicWhenPaused: boolean;
  screenShake: boolean;
  reducedMotion: boolean;
  showGrid: boolean;
  controls: 'arrows' | 'wasd' | 'both';
  localAnalytics: boolean;
  practiceInfiniteLives: boolean;
}

export interface LifetimeStatistics {
  totalRuns: number;
  totalPlayTimeSeconds: number;
  totalCapturedCells: number;
  totalLivesLost: number;
  totalLevelsCompleted: number;
  largestSingleCapturePercentage: number;
  highestCombo: number;
}

export interface VoidlineSaveData {
  version: number;
  campaignHighScore: number;
  arcadeHighScore: number;
  highestUnlockedLevel: number;
  bestScoreByLevel: Record<number, number>;
  bestTimeByLevel: Record<number, number>;
  bestCaptureByLevel: Record<number, number>;
  medalsByLevel: Record<number, 'bronze' | 'silver' | 'gold'>;
  dailyChallengeRecords: Record<string, { score: number; completed: boolean }>;
  settings: GameSettings;
  statistics: LifetimeStatistics;
}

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
}

export interface EnemySpawnConfig {
  behavior: EnemyBehavior;
  count: number;
  speed: number;
  radius: number;
}

export interface ObstacleConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}
