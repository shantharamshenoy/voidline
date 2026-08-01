export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
  pauseMusicWhenPaused: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 1,
  musicVolume: 0.7,
  effectsVolume: 0.85,
  muted: false,
  pauseMusicWhenPaused: false
};

export const clampVolume = (volume: number): number => Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0));
