import { clampVolume, DEFAULT_AUDIO_SETTINGS, type AudioSettings } from './AudioSettings';
import { MUSIC_TRACK_FILES, MusicTrack, SOUND_EFFECT_FILES, SoundEffect } from './AudioTracks';

const CROSS_FADE_MS = 1500;
type AudioFactory = (src: string) => HTMLAudioElement;

export class AudioManager {
  private settings: AudioSettings;
  private current: HTMLAudioElement | null = null;
  private currentTrack: MusicTrack | null = null;
  private stingers = new Set<HTMLAudioElement>();
  private unlocked = false;
  private hidden = false;
  private duckMultiplier = 1;
  private pausedByGame = false;
  private fadeGeneration = 0;
  private readonly createAudio: AudioFactory;
  private readonly audioAvailable: boolean;

  public constructor(
    settings: Partial<AudioSettings> = {},
    private readonly persist: (settings: AudioSettings) => void = () => undefined,
    createAudio?: AudioFactory
  ) {
    this.audioAvailable = Boolean(createAudio || typeof Audio !== 'undefined');
    this.createAudio = createAudio ?? ((src) => new Audio(src));
    this.settings = { ...DEFAULT_AUDIO_SETTINGS, ...settings };
    this.settings.masterVolume = clampVolume(this.settings.masterVolume);
    this.settings.musicVolume = clampVolume(this.settings.musicVolume);
    this.settings.effectsVolume = clampVolume(this.settings.effectsVolume);
    // Creating and preloading is safe: play() is never called before unlock().
    if (this.audioAvailable) {
      this.current = this.makeMusic(MusicTrack.Menu);
      this.current.preload = 'auto';
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.handleVisibility);
  }

  public get isUnlocked(): boolean { return this.unlocked; }
  public get track(): MusicTrack | null { return this.currentTrack; }
  public get audioSettings(): Readonly<AudioSettings> { return this.settings; }

  public async unlock(): Promise<void> {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.current) await this.playMusic(MusicTrack.Menu);
  }

  public async playMusic(track: MusicTrack): Promise<void> {
    if (this.currentTrack === track) return;
    if (!this.unlocked) return;
    if (this.current && this.currentTrack === null && track === MusicTrack.Menu) {
      this.currentTrack = track;
      this.applyMusicVolume();
      await this.safePlay(this.current);
      return;
    }
    await this.crossFade(track);
  }

  public stopMusic(fadeMs = CROSS_FADE_MS): void {
    const outgoing = this.current;
    this.current = null;
    this.currentTrack = null;
    if (outgoing) void this.fade(outgoing, outgoing.volume, 0, fadeMs).then(() => this.disposeAudio(outgoing));
  }

  public async crossFade(track: MusicTrack): Promise<void> {
    if (this.currentTrack === track || !this.unlocked || !this.audioAvailable) return;
    const outgoing = this.current;
    const incoming = this.makeMusic(track);
    incoming.volume = 0;
    this.current = incoming;
    this.currentTrack = track;
    const played = await this.safePlay(incoming);
    if (!played) return;
    const target = this.musicOutputVolume();
    const generation = ++this.fadeGeneration;
    const fades = [this.fade(incoming, 0, target, CROSS_FADE_MS, generation)];
    if (outgoing) fades.push(this.fade(outgoing, outgoing.volume, 0, CROSS_FADE_MS, generation).then(() => this.disposeAudio(outgoing)));
    await Promise.all(fades);
  }

  public async playSfx(effect: SoundEffect): Promise<void> {
    if (!this.unlocked) return;
    const audio = this.createAudio(SOUND_EFFECT_FILES[effect]);
    audio.loop = false;
    audio.preload = 'auto';
    audio.volume = this.sfxOutputVolume();
    this.stingers.add(audio);
    const cleanup = (): void => { this.stingers.delete(audio); this.disposeAudio(audio); };
    audio.addEventListener('ended', cleanup, { once: true });
    if (!await this.safePlay(audio)) cleanup();
  }

  public async playCompletion(effect: SoundEffect.LevelComplete | SoundEffect.WorldComplete): Promise<void> {
    const music = this.current;
    if (music && !music.paused) music.pause();
    await this.playSfxAndWait(effect);
    if (music && music === this.current && !this.pausedByGame) await this.safePlay(music);
  }

  public async playLifeLost(): Promise<void> {
    this.duckMultiplier = 0.35;
    this.applyMusicVolume();
    await this.playSfxAndWait(SoundEffect.LifeLost);
    this.duckMultiplier = 1;
    this.applyMusicVolume();
  }

  public async playGameOver(finalCompletion = false): Promise<void> {
    const outgoing = this.current;
    this.current = null;
    this.currentTrack = null;
    if (outgoing) await this.fade(outgoing, outgoing.volume, 0, CROSS_FADE_MS).then(() => this.disposeAudio(outgoing));
    await this.playSfxAndWait(finalCompletion ? SoundEffect.VoidlineComplete : SoundEffect.GameOver);
    await this.crossFade(MusicTrack.Menu);
  }

  public setMusicVolume(value: number): void { this.settings.musicVolume = clampVolume(value); this.changed(); }
  public setSfxVolume(value: number): void { this.settings.effectsVolume = clampVolume(value); this.changed(); }
  public setMasterVolume(value: number): void { this.settings.masterVolume = clampVolume(value); this.changed(); }
  public setMute(value: boolean): void { this.settings.muted = value; this.changed(); }
  public setPauseMusicWhenPaused(value: boolean): void { this.settings.pauseMusicWhenPaused = value; this.changed(); }

  public pause(): void {
    if (!this.settings.pauseMusicWhenPaused || !this.current || this.current.paused) return;
    this.pausedByGame = true;
    this.current.pause();
  }

  public resume(): void {
    if (!this.pausedByGame) return;
    this.pausedByGame = false;
    if (this.current) void this.safePlay(this.current);
  }

  public dispose(): void {
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.handleVisibility);
    ++this.fadeGeneration;
    if (this.current) this.disposeAudio(this.current);
    this.stingers.forEach((audio) => this.disposeAudio(audio));
    this.stingers.clear();
    this.current = null;
    this.currentTrack = null;
  }

  private readonly handleVisibility = (): void => { this.hidden = typeof document !== 'undefined' && document.hidden; this.applyMusicVolume(); };
  private makeMusic(track: MusicTrack): HTMLAudioElement { const audio = this.createAudio(MUSIC_TRACK_FILES[track]); audio.loop = true; audio.preload = track === MusicTrack.Menu ? 'auto' : 'metadata'; return audio; }
  private musicOutputVolume(): number { return this.settings.muted ? 0 : this.settings.masterVolume * this.settings.musicVolume * this.duckMultiplier * (this.hidden ? 0.2 : 1); }
  private sfxOutputVolume(): number { return this.settings.muted ? 0 : this.settings.masterVolume * this.settings.effectsVolume; }
  private applyMusicVolume(): void { if (this.current) this.current.volume = this.musicOutputVolume(); }
  private changed(): void { this.applyMusicVolume(); this.stingers.forEach((audio) => { audio.volume = this.sfxOutputVolume(); }); this.persist({ ...this.settings }); }
  private async safePlay(audio: HTMLAudioElement): Promise<boolean> { try { await audio.play(); return true; } catch { return false; } }
  private playSfxAndWait(effect: SoundEffect): Promise<void> {
    if (!this.unlocked) return Promise.resolve();
    return new Promise((resolve) => {
      const audio = this.createAudio(SOUND_EFFECT_FILES[effect]); audio.loop = false; audio.preload = 'auto'; audio.volume = this.sfxOutputVolume(); this.stingers.add(audio);
      const done = (): void => { this.stingers.delete(audio); this.disposeAudio(audio); resolve(); };
      audio.addEventListener('ended', done, { once: true }); audio.addEventListener('error', done, { once: true });
      void this.safePlay(audio).then((played) => { if (!played) done(); });
    });
  }
  private fade(audio: HTMLAudioElement, from: number, to: number, duration: number, generation = ++this.fadeGeneration): Promise<void> {
    if (duration <= 0) { audio.volume = to; return Promise.resolve(); }
    const started = performance.now();
    return new Promise((resolve) => {
      const step = (now: number): void => {
        if (generation !== this.fadeGeneration && audio !== this.current) { resolve(); return; }
        const progress = Math.min(1, (now - started) / duration); audio.volume = clampVolume(from + (to - from) * progress);
        if (progress < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }
  private disposeAudio(audio: HTMLAudioElement): void { audio.pause(); audio.removeAttribute('src'); audio.load(); }
}
