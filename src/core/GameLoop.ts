export class GameLoop {
  private accumulator = 0;
  private previous = 0;
  private frame = 0;
  constructor(private readonly update: (step: number) => void, private readonly render: (alpha: number) => void, private readonly step = 1 / 120) {}
  public start(): void { if (!this.frame) this.frame = requestAnimationFrame(this.tick); }
  public stop(): void { cancelAnimationFrame(this.frame); this.frame = 0; this.previous = 0; }
  private readonly tick = (time: number): void => {
    const delta = this.previous ? Math.min(0.1, (time - this.previous) / 1000) : 0;
    this.previous = time; this.accumulator += delta;
    while (this.accumulator >= this.step) { this.update(this.step); this.accumulator -= this.step; }
    this.render(this.accumulator / this.step);
    this.frame = requestAnimationFrame(this.tick);
  };
}
