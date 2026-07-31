export type SoundName = 'navigate' | 'start' | 'trail' | 'capture' | 'large' | 'combo' | 'life' | 'complete' | 'gameover' | 'extra';
export class AudioManager {
  private context?: AudioContext;
  public muted = false;
  public volume = 0.5;
  public unlock(): void { this.context ??= new AudioContext(); void this.context.resume(); }
  public play(name: SoundName): void {
    if (this.muted || !this.context) return;
    const frequencies: Record<SoundName, number> = { navigate: 260, start: 440, trail: 520, capture: 700, large: 900, combo: 820, life: 120, complete: 1040, gameover: 80, extra: 1250 };
    const oscillator = this.context.createOscillator(), gain = this.context.createGain();
    oscillator.frequency.value = frequencies[name]; gain.gain.setValueAtTime(this.volume * 0.12, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.12);
    oscillator.connect(gain).connect(this.context.destination); oscillator.start(); oscillator.stop(this.context.currentTime + 0.13);
  }
}
