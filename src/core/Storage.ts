import type { GameSettings, LifetimeStatistics, VoidlineSaveData } from './Types';

export const STORAGE_KEY = 'voidline-save-v2';
export const PREVIOUS_STORAGE_KEY = 'voidline-save-v1';
export const LEGACY_STORAGE_KEY = 'grid-cutter-save-v1';
const STORAGE_VERSION = 2;

const defaultSettings = (): GameSettings => ({
  masterVolume: 1,
  musicVolume: 0.7,
  effectsVolume: 0.85,
  muted: false,
  pauseMusicWhenPaused: false,
  screenShake: true,
  reducedMotion: false,
  showGrid: true,
  controls: 'both'
  ,localAnalytics: true,
  practiceInfiniteLives: false
});

const defaultStatistics = (): LifetimeStatistics => ({
  totalRuns: 0,
  totalPlayTimeSeconds: 0,
  totalCapturedCells: 0,
  totalLivesLost: 0,
  totalLevelsCompleted: 0,
  largestSingleCapturePercentage: 0,
  highestCombo: 0
});

export const createDefaultSave = (): VoidlineSaveData => ({
  version: STORAGE_VERSION,
  campaignHighScore: 0,
  arcadeHighScore: 0,
  highestUnlockedLevel: 1,
  bestScoreByLevel: {},
  bestTimeByLevel: {},
  bestCaptureByLevel: {},
  medalsByLevel: {},
  dailyChallengeRecords: {},
  settings: defaultSettings(),
  statistics: defaultStatistics()
});

const getStorage = (): Storage | null => {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage as Storage;
  }
  return null;
};

const mergeSave = (value: unknown, fallback: VoidlineSaveData): VoidlineSaveData | null => {
  if (!value || typeof value !== 'object') return null;
  const parsed = value as Partial<VoidlineSaveData>;
  const legacy = parsed as Partial<VoidlineSaveData> & { highScore?: number; version?: number };
  if (typeof legacy.version !== 'number' || legacy.version < 1 || legacy.version > STORAGE_VERSION) return null;
  const highestUnlockedLevel = Math.max(1, Math.min(500, Number(legacy.highestUnlockedLevel) || 1));
  return { ...fallback, ...parsed, version: STORAGE_VERSION, highestUnlockedLevel, campaignHighScore: legacy.campaignHighScore ?? legacy.highScore ?? 0, arcadeHighScore: legacy.arcadeHighScore ?? 0, settings: { ...fallback.settings, ...(parsed.settings ?? {}) }, statistics: { ...fallback.statistics, ...(parsed.statistics ?? {}) } };
};

export const loadSave = (): VoidlineSaveData => {
  const fallback = createDefaultSave();
  const storage = getStorage();
  if (!storage) return fallback;
  try {
    let raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const previousRaw = storage.getItem(PREVIOUS_STORAGE_KEY);
      const legacyRaw = previousRaw ?? storage.getItem(LEGACY_STORAGE_KEY);
      if (!legacyRaw) return fallback;
      const migrated = mergeSave(JSON.parse(legacyRaw), fallback);
      if (!migrated) return fallback;
      storage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      storage.removeItem(PREVIOUS_STORAGE_KEY);
      storage.removeItem(LEGACY_STORAGE_KEY);
      return migrated;
    }
    return mergeSave(JSON.parse(raw), fallback) ?? fallback;
  } catch {
    return fallback;
  }
};

export const saveGame = (save: VoidlineSaveData): void => {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(save));
};

export const resetProgressPreservingSettings = (): VoidlineSaveData => {
  const existing = loadSave();
  const reset = { ...createDefaultSave(), settings: { ...existing.settings } };
  saveGame(reset);
  return reset;
};

export const factoryReset = (): VoidlineSaveData => {
  const storage = getStorage();
  storage?.removeItem(STORAGE_KEY);
  storage?.removeItem(LEGACY_STORAGE_KEY);
  storage?.removeItem(PREVIOUS_STORAGE_KEY);
  const reset = createDefaultSave();
  saveGame(reset);
  return reset;
};
