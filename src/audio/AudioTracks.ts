export enum MusicTrack {
  Menu,
  PulseGrid,
  OuterThreat,
  FractureCircuit,
  EventHorizon,
  Containment
}

export enum SoundEffect {
  LevelComplete,
  LifeLost,
  GameOver,
  WorldComplete,
  VoidlineComplete
}

export const MUSIC_TRACK_FILES: Record<MusicTrack, string> = {
  [MusicTrack.Menu]: '/audio/music/menu-theme.mp3',
  [MusicTrack.PulseGrid]: '/audio/music/pulse-grid.mp3',
  [MusicTrack.OuterThreat]: '/audio/music/outer-threat.mp3',
  [MusicTrack.FractureCircuit]: '/audio/music/fracture-circuit.mp3',
  [MusicTrack.EventHorizon]: '/audio/music/event-horizon.mp3',
  [MusicTrack.Containment]: '/audio/music/containment.mp3'
};

export const SOUND_EFFECT_FILES: Record<SoundEffect, string> = {
  [SoundEffect.LevelComplete]: '/audio/music/level-complete.mp3',
  [SoundEffect.LifeLost]: '/audio/music/life-lost.mp3',
  [SoundEffect.GameOver]: '/audio/music/game-over.mp3',
  [SoundEffect.WorldComplete]: '/audio/music/world-complete.mp3',
  [SoundEffect.VoidlineComplete]: '/audio/music/voidline-complete.mp3'
};

export function musicForLevel(level: number): MusicTrack {
  if (level <= 100) return MusicTrack.PulseGrid;
  if (level <= 200) return MusicTrack.OuterThreat;
  if (level <= 300) return MusicTrack.FractureCircuit;
  if (level <= 400) return MusicTrack.EventHorizon;
  return MusicTrack.Containment;
}
