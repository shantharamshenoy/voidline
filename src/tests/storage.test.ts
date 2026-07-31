import { describe, expect, it, beforeEach } from 'vitest';
import { createDefaultSave, factoryReset, LEGACY_STORAGE_KEY, loadSave, PREVIOUS_STORAGE_KEY, resetProgressPreservingSettings, saveGame, STORAGE_KEY } from '../core/Storage';

const localStorageMock = (() => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear()
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, configurable: true });

describe('Storage', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('creates a default save when storage is empty', () => {
    const save = loadSave();
    expect(save.campaignHighScore).toBe(0);
    expect(save.settings.controls).toBe('both');
  });

  it('persists and loads a save', () => {
    const save = createDefaultSave();
    save.campaignHighScore = 4200;
    saveGame(save);
    const loaded = loadSave();
    expect(loaded.campaignHighScore).toBe(4200);
  });

  it('recovers from corrupt JSON', () => {
    localStorageMock.setItem(LEGACY_STORAGE_KEY, '{broken');
    expect(loadSave()).toEqual(createDefaultSave());
  });

  it('migrates the legacy working-title save without losing unlocks', () => {
    const legacy = createDefaultSave(); legacy.highestUnlockedLevel = 37; legacy.campaignHighScore = 12345;
    localStorageMock.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    expect(loadSave().highestUnlockedLevel).toBe(37);
    expect(JSON.parse(localStorageMock.getItem(STORAGE_KEY)!).campaignHighScore).toBe(12345);
    expect(localStorageMock.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('resets progress while preserving settings', () => {
    const save = createDefaultSave(); save.highestUnlockedLevel = 10; save.campaignHighScore = 999; save.settings.muted = true; saveGame(save);
    const reset = resetProgressPreservingSettings();
    expect(reset.highestUnlockedLevel).toBe(1); expect(reset.campaignHighScore).toBe(0); expect(reset.settings.muted).toBe(true);
  });

  it('factory resets settings and removes the legacy key', () => {
    const save = createDefaultSave(); save.settings.masterVolume = .1; saveGame(save); localStorageMock.setItem(LEGACY_STORAGE_KEY, JSON.stringify(save));
    expect(factoryReset().settings.masterVolume).toBe(createDefaultSave().settings.masterVolume);
    expect(localStorageMock.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('persists a Level 10 unlock across reloads', () => {
    const save = createDefaultSave(); save.highestUnlockedLevel = 10; saveGame(save);
    expect(loadSave().highestUnlockedLevel).toBe(10);
  });

  it('migrates a version-one 100-level save and adds safe defaults', () => {
    localStorageMock.setItem(PREVIOUS_STORAGE_KEY, JSON.stringify({ version: 1, highScore: 8888, highestUnlockedLevel: 73, settings: { muted: true }, statistics: { totalRuns: 4 } }));
    const migrated = loadSave();
    expect(migrated).toMatchObject({ version: 2, campaignHighScore: 8888, arcadeHighScore: 0, highestUnlockedLevel: 73 });
    expect(migrated.settings).toMatchObject({ muted: true, localAnalytics: true });
    expect(localStorageMock.getItem(PREVIOUS_STORAGE_KEY)).toBeNull();
  });

  it('clamps migrated unlocks to the 500-level campaign', () => {
    localStorageMock.setItem(PREVIOUS_STORAGE_KEY, JSON.stringify({ version: 1, highestUnlockedLevel: 999 }));
    expect(loadSave().highestUnlockedLevel).toBe(500);
  });
});
