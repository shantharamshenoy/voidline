import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioManager } from '../audio/AudioManager';
import { musicForLevel, MusicTrack } from '../audio/AudioTracks';

class FakeAudio extends EventTarget {
  public loop = false;
  public preload = '';
  public volume = 1;
  public paused = true;
  public currentTime = 0;
  public playCalls = 0;
  public removed = false;
  public readonly originalSrc: string;
  public constructor(public src: string) { super(); this.originalSrc = src; }
  public play(): Promise<void> { this.paused = false; this.playCalls += 1; if (!this.loop) queueMicrotask(() => this.dispatchEvent(new Event('ended'))); return Promise.resolve(); }
  public pause(): void { this.paused = true; }
  public removeAttribute(name: string): void { if (name === 'src') { this.src = ''; this.removed = true; } }
  public load(): void { /* media reset */ }
}

describe('AudioManager', () => {
  let audio: FakeAudio[];
  beforeEach(() => {
    audio = [];
    let now = performance.now();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { now += 800; queueMicrotask(() => callback(now)); return 1; });
  });

  const manager = (persist = vi.fn()) => new AudioManager({}, persist, (src) => {
    const element = new FakeAudio(src); audio.push(element); return element as unknown as HTMLAudioElement;
  });

  it('preloads menu music but waits for unlock before playing', async () => {
    const subject = manager();
    expect(audio[0].src).toBe('/audio/music/menu-theme.mp3');
    expect(audio[0].playCalls).toBe(0);
    await subject.unlock();
    expect(audio[0].playCalls).toBe(1);
    expect(subject.track).toBe(MusicTrack.Menu);
  });

  it('does not duplicate or restart the current music', async () => {
    const subject = manager(); await subject.unlock();
    await subject.playMusic(MusicTrack.Menu);
    expect(audio).toHaveLength(1);
    expect(audio[0].playCalls).toBe(1);
  });

  it('crossfades world music and disposes the outgoing audio', async () => {
    const subject = manager(); await subject.unlock();
    await subject.crossFade(MusicTrack.OuterThreat);
    expect(subject.track).toBe(MusicTrack.OuterThreat);
    expect(audio[1].src).toBe('/audio/music/outer-threat.mp3');
    expect(audio[0].removed).toBe(true);
    expect(audio[1].volume).toBeCloseTo(0.7);
  });

  it('ducks music during life lost and restores its previous output', async () => {
    const subject = manager(); await subject.unlock();
    const promise = subject.playLifeLost();
    expect(audio[0].volume).toBeCloseTo(0.245);
    await promise;
    expect(audio[0].volume).toBeCloseTo(0.7);
  });

  it('returns to menu music after game over', async () => {
    const subject = manager(); await subject.unlock(); await subject.crossFade(MusicTrack.PulseGrid);
    await subject.playGameOver();
    expect(subject.track).toBe(MusicTrack.Menu);
    expect(audio.some((item) => item.originalSrc.includes('game-over.mp3'))).toBe(true);
  });

  it('persists mute and volume changes', () => {
    const persist = vi.fn(); const subject = manager(persist);
    subject.setMute(true); subject.setMasterVolume(0.4); subject.setMusicVolume(0.3); subject.setSfxVolume(0.2);
    expect(persist).toHaveBeenLastCalledWith(expect.objectContaining({ muted: true, masterVolume: 0.4, musicVolume: 0.3, effectsVolume: 0.2 }));
  });

  it('routes all five 100-level bands', () => {
    expect([1, 101, 201, 301, 401, 500].map(musicForLevel)).toEqual([
      MusicTrack.PulseGrid, MusicTrack.OuterThreat, MusicTrack.FractureCircuit,
      MusicTrack.EventHorizon, MusicTrack.Containment, MusicTrack.Containment
    ]);
  });
});
