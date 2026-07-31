export class ScoreSystem {
  public score = 0;
  public combo = 1;
  private lastCaptureAt = 0;
  private readonly awardedLifeThresholds = new Set<number>();
  public extraLivesEarned = 0;

  public addCapture(capturedCells: number, boardPercentage: number, trailLength: number, proximity: number, level: number): number {
    const levelMultiplier = 1 + (level - 1) * 0.05;
    const baseScore = capturedCells * 10 * levelMultiplier;
    let bonus = 0;

    if (boardPercentage >= 5 && boardPercentage < 10) bonus += 250;
    else if (boardPercentage >= 10 && boardPercentage < 15) bonus += 750;
    else if (boardPercentage >= 15 && boardPercentage < 20) bonus += 1500;
    else if (boardPercentage >= 20 && boardPercentage < 30) bonus += 3000;
    else if (boardPercentage >= 30) bonus += 6000;

    let riskMultiplier = 1;
    if (trailLength >= 15 && trailLength < 30) riskMultiplier = 1.25;
    else if (trailLength >= 30 && trailLength < 50) riskMultiplier = 1.5;
    else if (trailLength >= 50 && trailLength < 80) riskMultiplier = 2;
    else if (trailLength >= 80) riskMultiplier = 3;

    let proximityBonus = 0;
    if (proximity > 15) proximityBonus = 0;
    else if (proximity >= 10) proximityBonus = 250;
    else if (proximity >= 6) proximityBonus = 600;
    else if (proximity >= 3) proximityBonus = 1200;
    else proximityBonus = 2500;

    const comboMultiplier = this.updateCombo(boardPercentage);
    const earned = Math.round((baseScore * riskMultiplier + bonus * levelMultiplier + proximityBonus) * comboMultiplier);
    this.score += earned;
    this.lastCaptureAt = performance.now() / 1000;
    this.extraLivesEarned += this.collectExtraLives();
    return earned;
  }

  public completeLevel(level: number): number {
    const bonus = level * 1000;
    this.score += bonus;
    return bonus;
  }

  private updateCombo(boardPercentage: number): number {
    const now = performance.now() / 1000;
    if (boardPercentage < 2 || (this.lastCaptureAt > 0 && now - this.lastCaptureAt > 8)) {
      this.combo = 1;
      return 1;
    }

    const nextCombo = Math.min(6, this.combo + 1);
    this.combo = nextCombo;
    const multipliers = [1, 1.1, 1.2, 1.35, 1.5, 1.75];
    return multipliers[this.combo - 1];
  }

  private collectExtraLives(): number {
    let lives = 0;
    for (const threshold of [50000, 150000, 300000, 500000, 750000]) {
      if (this.score >= threshold && !this.awardedLifeThresholds.has(threshold)) {
        this.awardedLifeThresholds.add(threshold); lives += 1;
      }
    }
    return lives;
  }

  public completionBonuses(level: number, elapsed: number, par: number, lives: number, perfect: boolean): number {
    const multiplier = 1 + (level - 1) * 0.05;
    const time = elapsed <= par ? 5000 : elapsed <= par * 1.25 ? 3000 : elapsed <= par * 1.5 ? 1500 : 0;
    const total = Math.round(level * 1000 + time * multiplier + lives * 1000 * multiplier + (perfect ? 5000 * multiplier : 0));
    this.score += total;
    return total;
  }

  public resetCombo(): void {
    this.combo = 1;
  }
}
