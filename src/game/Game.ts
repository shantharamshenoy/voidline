import { Board } from './Board';
import { CaptureSystem } from './CaptureSystem';
import { EnemySystem } from './Enemy';
import { InputManager, isEditableTarget } from './InputManager';
import { Player } from './Player';
import { ScoreSystem } from './ScoreSystem';
import { CellType, GameMode, GameState } from '../core/Types';
import { getLevelByNumber } from './levels/levels';
import { validateLevels } from './levels/validateLevels';
import { GameLoop } from '../core/GameLoop';
import { AudioManager } from '../audio/AudioManager';
import { musicForLevel, MusicTrack, SoundEffect } from '../audio/AudioTracks';
import { factoryReset, loadSave, resetProgressPreservingSettings, saveGame } from '../core/Storage';
import { createLevelCompleteViewModel, getCapturePressureMultiplier, hasReachedCaptureTarget, highestUnlockedAfterCompletion, NEXT_LEVEL_ACTION_LABEL, stateAfterLifeLost, type LevelCompleteViewModel } from './GameLifecycle';
import { AnalyticsEventName, LocalAnalytics } from '../core/Analytics';
import { clampWorld, renderLevelSelector } from '../ui/LevelSelector';

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly status: HTMLDivElement;
  private readonly menu: HTMLDivElement;
  private readonly levelTitle: HTMLHeadingElement;
  private readonly levelSubtitle: HTMLParagraphElement;
  private readonly board: Board;
  private readonly player: Player;
  private readonly enemies: EnemySystem;
  private readonly captureSystem: CaptureSystem;
  private readonly inputs: InputManager;
  private readonly score: ScoreSystem;
  private state = GameState.MainMenu;
  private level = 1;
  private elapsed = 0;
  private movementCooldown = 0;
  private lives = 3;
  private lastSafe: [number, number] = [50, 0];
  private readonly loopController: GameLoop;
  private save = loadSave();
  private readonly audio = new AudioManager(this.save.settings, (settings) => {
    Object.assign(this.save.settings, settings);
    saveGame(this.save);
  });
  private readonly analytics = new LocalAnalytics(() => this.save.settings.localAnalytics);
  private readonly overlay: HTMLDivElement;
  private lifeLostTimer = 0;
  private largestCapture = 0;
  private comboPeak = 1;
  private levelStartScore = 0;
  private levelCompleteViewModel: LevelCompleteViewModel | null = null;
  private resetMode: 'progress' | 'factory' | null = null;
  private mode = GameMode.Campaign;
  private runStartedAt = 0;
  private levelsCompletedThisRun = 0;
  private livesUsed = 0;
  private selectedWorld = 1;
  private readonly context: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement, status: HTMLDivElement, menu: HTMLDivElement) {
    this.canvas = canvas;
    this.status = status;
    this.menu = menu;
    this.levelTitle = document.getElementById('current-level-title') as HTMLHeadingElement;
    this.levelSubtitle = document.getElementById('current-level-subtitle') as HTMLParagraphElement;
    this.board = new Board();
    this.player = new Player(this.board);
    this.enemies = new EnemySystem(this.board);
    this.captureSystem = new CaptureSystem();
    this.inputs = new InputManager();
    this.score = new ScoreSystem();
    this.context = canvas.getContext('2d')!;
    this.overlay = document.getElementById('game-overlay') as HTMLDivElement;
    this.inputs.setModalHandlers(() => !this.overlay.hidden, (event) => this.handleModalKeyDown(event));
    this.resize();
    window.addEventListener('resize', () => this.resize());
    validateLevels();
    this.loopController = new GameLoop((step) => this.update(step), () => this.render());
    const unlockAudio = (): void => { void this.audio.unlock(); };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === GameState.Playing) { this.transition(GameState.Paused); this.updateStatus(); } });
    this.menu.addEventListener('click', (event) => {
      const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
      if (action === 'start' || action === 'campaign') this.startRun(GameMode.Campaign, 1);
      if (action === 'continue') this.startRun(GameMode.Campaign, this.save.highestUnlockedLevel);
      if (action === 'arcade') this.startRun(GameMode.Arcade, 1);
      if (action === 'practice') { this.mode = GameMode.Practice; this.selectedWorld = Math.floor((this.save.highestUnlockedLevel - 1) / 25) + 1; this.transition(GameState.LevelSelect); this.updateStatus(); }
      if (action === 'daily') this.startRun(GameMode.DailyChallenge, this.getDailyLevel());
      if (action === 'levels') { this.mode = GameMode.Campaign; this.selectedWorld = Math.floor((this.save.highestUnlockedLevel - 1) / 25) + 1; this.transition(GameState.LevelSelect); this.updateStatus(); }
      if (action === 'world-prev') { this.selectedWorld = clampWorld(this.selectedWorld - 1); this.updateStatus(); }
      if (action === 'world-next') { this.selectedWorld = clampWorld(this.selectedWorld + 1); this.updateStatus(); }
      if (action === 'settings') { this.transition(GameState.Settings); this.updateStatus(); }
      if (action === 'menu') { this.transition(GameState.MainMenu); this.updateStatus(); }
      if (action?.startsWith('level-')) { const selected = Number(action.slice(6)); this.startRun(this.mode === GameMode.Practice ? GameMode.Practice : GameMode.Campaign, selected); }
      if (action === 'resume') { this.transition(GameState.Playing); this.updateStatus(); }
      if (action === 'toggle-mute') { this.audio.setMute(!this.save.settings.muted); this.updateStatus(); }
      if (action === 'toggle-pause-music') { this.audio.setPauseMusicWhenPaused(!this.save.settings.pauseMusicWhenPaused); this.updateStatus(); }
      if (action === 'reset-progress') this.showResetWarning('progress');
      if (action === 'factory-reset') this.showResetWarning('factory');
      if (action === 'toggle-analytics') { this.save.settings.localAnalytics = !this.save.settings.localAnalytics; saveGame(this.save); this.updateStatus(); }
      if (action === 'clear-analytics' && window.confirm('Clear local gameplay analytics? Campaign progress will be preserved.')) { this.analytics.clear(); this.showToast('Analytics cleared'); }
      if (action === 'export-analytics') this.downloadAnalytics();
    });
    this.menu.addEventListener('input', (event) => {
      const input = (event.target as HTMLElement).closest<HTMLInputElement>('[data-audio-setting]');
      if (!input) return;
      const value = Number(input.value) / 100;
      if (input.dataset.audioSetting === 'master') this.audio.setMasterVolume(value);
      if (input.dataset.audioSetting === 'music') this.audio.setMusicVolume(value);
      if (input.dataset.audioSetting === 'sfx') this.audio.setSfxVolume(value);
      this.updateAudioLabels();
    });
    this.menu.addEventListener('keydown', (event) => this.handleSelectorKeyDown(event));
    this.overlay.addEventListener('click', (event) => {
      const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
      if (action === 'next') this.startNextLevel();
      if (action === 'replay') this.startLevel(this.level);
      if (action === 'restart') { this.level = 1; this.lives = 3; this.score.score = 0; this.startLevel(1); }
      if (action === 'retry-level') this.startRun(GameMode.Campaign, this.level);
      if (action === 'new-arcade') this.startRun(GameMode.Arcade, 1);
      if (action === 'levels') { this.mode = GameMode.Practice; this.hideOverlay(); this.transition(GameState.LevelSelect); this.updateStatus(); }
      if (action === 'campaign') this.startRun(GameMode.Campaign, 1);
      if (action === 'menu') { this.transition(GameState.MainMenu); this.hideOverlay(); this.updateStatus(); }
      if (action === 'cancel-reset') { this.resetMode = null; this.hideOverlay(); }
      if (action === 'confirm-reset') this.showResetTyping();
      if (action === 'erase-progress') this.performReset();
    });
    this.overlay.addEventListener('input', () => { const input = this.overlay.querySelector<HTMLInputElement>('[data-reset-input]'); const button = this.overlay.querySelector<HTMLButtonElement>('[data-action="erase-progress"]'); if (button) button.disabled = input?.value.trim() !== 'RESET'; });
    this.overlay.addEventListener('keydown', (event) => { if (this.resetMode && event.target instanceof HTMLInputElement) { if (event.key === 'Escape') { event.preventDefault(); this.resetMode=null; this.hideOverlay(); } else if (event.key === 'Enter' && event.target.value.trim() === 'RESET') { event.preventDefault(); this.performReset(); } } });
    if (import.meta.env.DEV) window.addEventListener('keydown', (event) => { if (isEditableTarget(event.target) || !this.overlay.hidden) return; if (event.ctrlKey && event.shiftKey && event.key === 'Backspace' && window.confirm('Reset Voidline progress while preserving settings?')) this.performReset('progress'); });
    const url = new URL(window.location.href); if (url.searchParams.get('resetProgress') === 'true') { url.searchParams.delete('resetProgress'); history.replaceState({}, '', url); if (window.confirm('Reset Voidline progress while preserving settings?')) this.performReset('progress'); }
  }

  public start(): void {
    this.updateStatus();
    this.render();
    this.loopController.start();
  }

  private update(delta: number): void {
    const levelConfig = getLevelByNumber(this.level);
    if (this.state === GameState.LifeLost) {
      this.lifeLostTimer -= delta;
      if (this.lifeLostTimer <= 0 && this.state === GameState.LifeLost) this.transition(GameState.Playing);
      return;
    }
    if (this.inputs.consumePressed('enter') || this.inputs.consumePressed(' ')) {
      if (this.state === GameState.MainMenu) this.startLevel(this.level);
      else if (this.state === GameState.LevelComplete) this.startNextLevel();
    }
    const escapePressed = this.inputs.consumePressed('escape');
    if (this.inputs.consumePressed('p') || (escapePressed && (this.state === GameState.Playing || this.state === GameState.Paused))) {
      if (this.state === GameState.Playing || this.state === GameState.Paused) this.transition(this.state === GameState.Playing ? GameState.Paused : GameState.Playing);
    }
    if (this.inputs.consumePressed('r')) {
      if (this.state === GameState.GameOver) this.startRun(this.mode === GameMode.Arcade ? GameMode.Arcade : GameMode.Campaign, 1);
      else this.startLevel(this.level);
    }
    if (escapePressed && (this.state === GameState.LevelComplete || this.state === GameState.GameOver)) { this.transition(GameState.MainMenu); this.hideOverlay(); this.updateStatus(); return; }
    if (this.inputs.consumePressed('m')) { this.audio.setMute(!this.save.settings.muted); this.updateStatus(); }
    if (this.state !== GameState.Playing) return;
    this.elapsed += delta;
    this.movementCooldown -= delta;

    const movementKeys = {
      up: this.inputs.isDown('arrowup') || this.inputs.isDown('w'),
      down: this.inputs.isDown('arrowdown') || this.inputs.isDown('s'),
      left: this.inputs.isDown('arrowleft') || this.inputs.isDown('a'),
      right: this.inputs.isDown('arrowright') || this.inputs.isDown('d')
    };

    if (this.movementCooldown <= 0) {
      if (movementKeys.left) this.player.move(-1, 0, this.board);
      else if (movementKeys.right) this.player.move(1, 0, this.board);
      else if (movementKeys.up) this.player.move(0, -1, this.board);
      else if (movementKeys.down) this.player.move(0, 1, this.board);
      if (movementKeys.left || movementKeys.right || movementKeys.up || movementKeys.down) this.movementCooldown = 1 / (levelConfig.playerSpeed * 28);
    }
    if (!this.player.state.alive) { this.handleLifeLost(); this.player.state.alive = true; return; }

    const pulse = levelConfig.modifiers.includes('speed-pulse') && this.elapsed % 12 < 3 ? 1.2 : 1;
    const pressure = levelConfig.modifiers.includes('timed-pressure') && this.elapsed > levelConfig.parTimeSeconds ? Math.min(1.35, 1.1 + Math.floor((this.elapsed - levelConfig.parTimeSeconds) / 20) * 0.05) : 1;
    const capturePressure = getCapturePressureMultiplier(this.board.getCapturedPercentage());
    if (this.enemies.update(delta, pulse * pressure * capturePressure) === CellType.Trail) { this.handleLifeLost(); return; }

    const currentCell = this.board.getCell(this.player.state.x, this.player.state.y);
    if (this.enemies.enemies.some((enemy) => Math.hypot(enemy.x - this.player.state.x, enemy.y - this.player.state.y) <= enemy.radius * 0.4 + 0.3)) { this.handleLifeLost(); return; }

    if (this.player.state.trail.length > 0) {
      const currentCell = this.board.getCell(this.player.state.x, this.player.state.y);
      if (currentCell === CellType.Border || currentCell === CellType.Captured) {
        const trailPositions = this.player.state.trail.map(([x, y]) => [x, y] as [number, number]);
        const enemyPositions = this.enemies.enemies.map((enemy) => [Math.floor(enemy.x), Math.floor(enemy.y)] as [number, number]);
        this.completeTrail(trailPositions, enemyPositions);
        if (this.state !== GameState.Playing) return;
      }
    }

    this.updateStatus();
  }

  private startLevel(level: number): void {
    this.analytics.record(AnalyticsEventName.LevelStarted, { level, mode: this.mode });
    const config = getLevelByNumber(level); this.level = config.level; this.board.reset(); this.board.applyObstacles(config.obstacles);
    this.player.reset(this.board); this.enemies.configure(config.enemies, config.enemyCollisionEnabled); this.elapsed = 0; this.movementCooldown = 0; this.lifeLostTimer = 0; this.largestCapture = 0; this.comboPeak = 1; this.levelStartScore = this.score.score; this.levelCompleteViewModel = null; this.lastSafe = [this.player.state.x, this.player.state.y]; this.hideOverlay(); this.transition(GameState.Playing); void this.audio.crossFade(musicForLevel(level)); this.updateStatus();
  }

  private handleLifeLost(): void {
    if (this.state !== GameState.Playing) return;
    const result = stateAfterLifeLost(this.lives); this.lives = result.lives; this.board.clearTrail(); this.player.cancelTrail(); this.score.resetCombo();
    this.livesUsed += 1; this.save.statistics.totalLivesLost += 1; this.analytics.record(AnalyticsEventName.LifeLost, { level: this.level, mode: this.mode, payload: { cause: 'other' } }); saveGame(this.save);
    if (import.meta.env.DEV) console.debug('[Voidline] Life lost', { livesRemaining: this.lives, state: GameState[result.state] });
    if (result.state === GameState.GameOver) { this.enterGameOver(); return; }
    void this.audio.playLifeLost();
    [this.player.state.x, this.player.state.y] = this.lastSafe; this.player.state.alive = true; this.lifeLostTimer = 0.8; this.transition(GameState.LifeLost);
  }

  private completeTrail(trail: Array<[number, number]>, enemyPositions: Array<[number, number]>): void {
    if (this.state !== GameState.Playing) return;
    const captured = this.captureSystem.capture(this.board, trail, enemyPositions);
    const capturePercent = captured / ((this.board.columns - 2) * (this.board.rows - 2)) * 100;
    this.analytics.record(AnalyticsEventName.CaptureCompleted, { level: this.level, mode: this.mode, payload: { percentage: capturePercent, cells: captured } });
    this.score.addCapture(captured, capturePercent, trail.length, 10, this.level);
    this.player.completeTrail(); this.lastSafe = [this.player.state.x, this.player.state.y]; this.largestCapture = Math.max(this.largestCapture, capturePercent); this.comboPeak = Math.max(this.comboPeak, this.score.combo);
    const capturedPercentage = this.board.getCapturedPercentage();
    if (import.meta.env.DEV) console.debug('[Voidline] Trail completed', { playerPosition: { x: this.player.state.x, y: this.player.state.y }, newlyCapturedCells: captured, capturedPercentage, target: getLevelByNumber(this.level).captureTarget });
    if (hasReachedCaptureTarget(capturedPercentage, getLevelByNumber(this.level).captureTarget)) this.completeLevel();
    this.updateStatus();
  }

  private completeLevel(): void {
    if (this.state !== GameState.Playing) return;
    const config = getLevelByNumber(this.level); this.score.completionBonuses(this.level, this.elapsed, config.parTimeSeconds, this.lives, this.lives === 3 && this.largestCapture >= 10);
    if (this.mode === GameMode.Campaign) { this.save.campaignHighScore = Math.max(this.save.campaignHighScore, this.score.score); this.save.highestUnlockedLevel = highestUnlockedAfterCompletion(this.level, this.save.highestUnlockedLevel); this.save.bestScoreByLevel[this.level] = Math.max(this.save.bestScoreByLevel[this.level] ?? 0, this.score.score - this.levelStartScore); }
    if (this.mode === GameMode.Campaign) { const bestTime = this.save.bestTimeByLevel[this.level]; if (!bestTime || this.elapsed < bestTime) this.save.bestTimeByLevel[this.level] = this.elapsed; }
    this.levelsCompletedThisRun += 1; this.save.statistics.totalLevelsCompleted += 1; this.analytics.record(AnalyticsEventName.LevelCompleted, { level: this.level, mode: this.mode, payload: { time: this.elapsed, score: this.score.score - this.levelStartScore } }); saveGame(this.save);
    this.levelCompleteViewModel = createLevelCompleteViewModel({ completedLevel: this.level, levelScore: this.score.score - this.levelStartScore, totalScore: this.score.score, capturedPercentage: this.board.getCapturedPercentage(), completionTimeSeconds: this.elapsed, livesRemaining: this.lives, largestCapturePercentage: this.largestCapture, comboPeak: this.comboPeak });
    this.transition(GameState.LevelComplete);
    if (this.level === 500) void this.audio.playGameOver(true);
    else void this.audio.playCompletion(this.level % 25 === 0 ? SoundEffect.WorldComplete : SoundEffect.LevelComplete);
    this.showLevelComplete(this.levelCompleteViewModel);
    if (import.meta.env.DEV) console.debug('[Voidline] Level completed', { completedLevel: this.level, nextLevelNumber: this.levelCompleteViewModel.nextLevel, highestUnlockedLevel: this.save.highestUnlockedLevel });
  }

  private enterGameOver(): void { this.lives = 0; if (this.mode === GameMode.Arcade) this.save.arcadeHighScore = Math.max(this.save.arcadeHighScore, this.score.score); else if (this.mode === GameMode.Campaign) this.save.campaignHighScore = Math.max(this.save.campaignHighScore, this.score.score); saveGame(this.save); this.transition(GameState.GameOver); void this.audio.playGameOver(); const campaignButtons = `<button data-action="retry-level">Retry Level</button><button data-action="levels">Level Select</button><button data-action="campaign">New Run from Level 1</button>`; const arcadeButtons = `<button data-action="new-arcade">New Arcade Run</button>`; this.showOverlay(`<h2>Game Over</h2><p>${this.mode.toUpperCase()} · Final score ${this.score.score}</p><p>Failed level ${this.level} · Levels completed ${this.levelsCompletedThisRun}</p><p>Largest capture ${this.largestCapture.toFixed(1)}% · Highest combo ${this.comboPeak}</p>${this.mode === GameMode.Arcade ? arcadeButtons : campaignButtons}<button data-action="menu">Main Menu</button>`); }
  private startNextLevel(): void { if (this.state !== GameState.LevelComplete || !this.levelCompleteViewModel?.nextLevel) return; const requestedLevel = this.levelCompleteViewModel.nextLevel; this.startLevel(requestedLevel); if (import.meta.env.DEV) console.debug('[Voidline] Loading next level', { requestedLevel, loadedLevel: this.level }); }
  private showLevelComplete(model: LevelCompleteViewModel): void {
    if (model.isFinalLevel) { this.showOverlay(`<h2>VOIDLINE COMPLETE</h2><h3>THE VOID IS CONTAINED</h3><p>Level ${model.completedLevel} · Score ${model.levelScore} · Total ${model.totalScore}</p><p>Area ${model.capturedPercentage.toFixed(1)}% / Target ${model.captureTarget}%</p><p>Time ${model.completionTimeSeconds.toFixed(1)}s / Par ${model.parTimeSeconds}s</p><p>Lives ${model.livesRemaining} · Largest ${model.largestCapturePercentage.toFixed(1)}% · Combo peak ${model.comboPeak}</p><button data-action="replay">Replay Level 500</button><button data-action="levels">Level Select</button><button data-action="campaign">New Campaign</button><button data-action="menu">Main Menu</button>`); return; }
    this.showOverlay(`<h2>Level Complete</h2><p>Level ${model.completedLevel} · Score ${model.levelScore} · Total ${model.totalScore}</p><p>Area ${model.capturedPercentage.toFixed(1)}% / Target ${model.captureTarget}%</p><p>Time ${model.completionTimeSeconds.toFixed(1)}s / Par ${model.parTimeSeconds}s</p><p>Lives ${model.livesRemaining} · Largest ${model.largestCapturePercentage.toFixed(1)}% · Combo peak ${model.comboPeak}</p><p class="level-complete__next">Next: Level ${model.nextLevel} — ${model.nextLevelName}</p><button data-action="next">${NEXT_LEVEL_ACTION_LABEL}</button><button data-action="replay">Replay</button><button data-action="menu">Main Menu</button>`);
  }
  private showOverlay(content: string): void { this.overlay.innerHTML = `<div class="game-overlay__panel">${content}</div>`; this.overlay.hidden = false; this.overlay.querySelector<HTMLButtonElement>('button')?.focus(); }
  private hideOverlay(): void { this.overlay.hidden = true; this.overlay.innerHTML = ''; }
  private transition(next: GameState): void { if (this.state === next) return; const from = this.state; this.state = next; if (next === GameState.Paused) this.audio.pause(); else if (from === GameState.Paused) this.audio.resume(); if ([GameState.MainMenu, GameState.Settings, GameState.Statistics, GameState.LevelSelect].includes(next)) void this.audio.crossFade(MusicTrack.Menu); if (import.meta.env.DEV) console.debug('[Voidline] State transition', { from: GameState[from], to: GameState[next] }); }
  private startRun(mode: GameMode, level: number): void { this.mode = mode; this.score.score = 0; this.score.resetCombo(); this.lives = 3; this.levelsCompletedThisRun = 0; this.livesUsed = 0; this.runStartedAt = performance.now() / 1000; this.save.statistics.totalRuns += 1; this.analytics.startRun(mode); saveGame(this.save); this.startLevel(level); }
  private getDailyLevel(): number { const date = new Date(); const key = `${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}-2`; let hash=2166136261; for(const char of key){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);} return Math.abs(hash)%500+1; }
  private showResetWarning(mode: 'progress' | 'factory'): void { this.resetMode = mode; this.showOverlay(`<h2>Reset all progress?</h2><p>This will erase unlocked levels, scores, medals, and statistics.<br>This cannot be undone.</p><button data-action="cancel-reset">Cancel</button><button data-action="confirm-reset">Continue</button>`); }
  private showResetTyping(): void { this.showOverlay(`<h2>Type RESET to confirm</h2><input data-reset-input aria-label="Type RESET to confirm" autocomplete="off"><div><button data-action="cancel-reset">Cancel</button><button data-action="erase-progress" disabled>Erase Progress</button></div>`); requestAnimationFrame(() => this.overlay.querySelector<HTMLInputElement>('input')?.focus()); }
  private performReset(mode = this.resetMode): void { if (!mode) return; this.save = mode === 'factory' ? factoryReset() : resetProgressPreservingSettings(); this.audio.setMasterVolume(this.save.settings.masterVolume); this.audio.setMusicVolume(this.save.settings.musicVolume); this.audio.setSfxVolume(this.save.settings.effectsVolume); this.audio.setMute(this.save.settings.muted); this.audio.setPauseMusicWhenPaused(this.save.settings.pauseMusicWhenPaused); this.score.score = 0; this.score.resetCombo(); this.level = 1; this.lives = 3; this.selectedWorld = 1; this.board.reset(); this.player.reset(this.board); this.enemies.configure(getLevelByNumber(1).enemies); this.resetMode = null; this.hideOverlay(); this.transition(GameState.MainMenu); this.updateStatus(); this.showToast('Progress reset successfully'); }
  private showToast(message: string): void { const toast = document.createElement('div'); toast.className = 'voidline-toast'; toast.textContent = message; document.body.append(toast); window.setTimeout(() => toast.remove(), 2400); }
  private downloadAnalytics(): void { const blob = new Blob([this.analytics.exportJson()], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'voidline-analytics.json'; link.click(); URL.revokeObjectURL(link.href); }

  private render(): void {
    const { width, height } = this.canvas;
    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = '#07111f';
    this.context.fillRect(0, 0, width, height);

    const cellWidth = width / this.board.columns;
    const cellHeight = height / this.board.rows;

    for (let y = 0; y < this.board.rows; y += 1) {
      for (let x = 0; x < this.board.columns; x += 1) {
        const cell = this.board.getCell(x, y);
        this.context.fillStyle = cell === CellType.Captured
          ? '#23d7c0'
          : cell === CellType.Trail
            ? '#ffd166'
            : cell === CellType.Border
              ? '#405bff'
              : cell === CellType.Obstacle
                ? '#7f5af0'
                : '#11223d';
        this.context.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
      }
    }

    this.context.fillStyle = '#f2f2f2';
    this.context.beginPath();
    this.context.arc(this.player.state.x * cellWidth + cellWidth / 2, this.player.state.y * cellHeight + cellHeight / 2, Math.min(cellWidth, cellHeight) * 0.3, 0, Math.PI * 2);
    this.context.fill();

    this.enemies.enemies.forEach((enemy) => {
      this.context.fillStyle = '#ff5d73';
      this.context.beginPath();
      this.context.arc(enemy.x * cellWidth + cellWidth / 2, enemy.y * cellHeight + cellHeight / 2, Math.max(3, Math.min(cellWidth, cellHeight) * enemy.radius * 0.16), 0, Math.PI * 2);
      this.context.fill();
    });

  }

  private resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const availableWidth = rect?.width ?? 960;
    const availableHeight = rect?.height ?? 672;
    const width = Math.max(320, Math.min(availableWidth, availableHeight / 0.7));
    const height = width * 0.7;
    this.canvas.width = width;
    this.canvas.height = height;
  }

  private updateStatus(): void {
    const levelConfig = getLevelByNumber(this.level);
    const modeLabel = this.mode === GameMode.DailyChallenge ? 'Daily Challenge' : this.mode.charAt(0).toUpperCase() + this.mode.slice(1);
    this.levelTitle.textContent = `LEVEL ${levelConfig.level} — ${levelConfig.name}`.toUpperCase();
    this.levelSubtitle.textContent = modeLabel.toUpperCase();
    this.levelSubtitle.hidden = this.mode !== GameMode.DailyChallenge;
    this.status.innerHTML = `
      <h2>LIVE STATUS</h2>
      <dl class="live-status__stats">
        <div><dt>Mode</dt><dd>${modeLabel}</dd></div>
        <div><dt>Score</dt><dd>${this.score.score.toLocaleString()}</dd></div>
        <div><dt>Area</dt><dd>${this.board.getCapturedPercentage().toFixed(1)}%</dd></div>
        <div><dt>Target</dt><dd>${levelConfig.captureTarget}%</dd></div>
        <div><dt>Lives</dt><dd>${'♥'.repeat(this.lives) || '0'}</dd></div>
        <div><dt>Combo</dt><dd>×${this.score.combo}</dd></div>
        <div><dt>Time</dt><dd>${Math.floor(this.elapsed / 60).toString().padStart(2, '0')}:${Math.floor(this.elapsed % 60).toString().padStart(2, '0')}</dd></div>
        ${levelConfig.exteriorEnemies.length ? `<div><dt>Outside</dt><dd>${levelConfig.exteriorEnemies.reduce((sum, enemy) => sum + enemy.count, 0)}</dd></div>` : ''}
      </dl>
    `;
    if (this.state === GameState.MainMenu) this.menu.innerHTML = `<h3>VOIDLINE</h3><p>Claim the grid. Avoid the void.</p>${this.menuButton('campaign','New Campaign')}${this.save.highestUnlockedLevel > 1 ? this.menuButton('continue',`Continue — Level ${this.save.highestUnlockedLevel}`) : ''}${this.menuButton('arcade','Arcade')}${this.menuButton('practice','Practice')}${this.menuButton('daily','Daily Challenge')}${this.menuButton('levels','Level Select')}${this.menuButton('settings','Settings')}<p class="control-hint">Enter starts · Arrows/WASD move · P pauses · M mutes</p>`;
    else if (this.state === GameState.LevelSelect) renderLevelSelector(this.menu,{mode:this.mode===GameMode.Practice?'practice':'campaign',world:this.selectedWorld,highestUnlockedLevel:this.save.highestUnlockedLevel},this.save);
    else if (this.state === GameState.Settings) this.menu.innerHTML = `<h3>Settings</h3><fieldset><legend>Audio</legend>${this.volumeControl('master', 'Master Volume', this.save.settings.masterVolume)}${this.volumeControl('music', 'Music Volume', this.save.settings.musicVolume)}${this.volumeControl('sfx', 'SFX Volume', this.save.settings.effectsVolume)}<button data-action="toggle-mute">Mute: ${this.save.settings.muted ? 'On' : 'Off'}</button><button data-action="toggle-pause-music">Pause music when paused: ${this.save.settings.pauseMusicWhenPaused ? 'On' : 'Off'}</button></fieldset><p>Local gameplay analytics: <strong>${this.save.settings.localAnalytics ? 'On' : 'Off'}</strong></p><p>Analytics stay on this device and are never uploaded.</p><button data-action="toggle-analytics">Turn Analytics ${this.save.settings.localAnalytics ? 'Off' : 'On'}</button><button data-action="export-analytics">Export Analytics</button><button data-action="clear-analytics">Clear Analytics</button><p>Progress reset preserves audio, motion, grid, and control preferences. Factory reset restores everything.</p><button data-action="reset-progress">Reset Progress Only</button><button data-action="factory-reset">Factory Reset</button><button data-action="menu">Back</button>`;
    else if (this.state === GameState.Paused) this.menu.innerHTML = `<h3>Paused</h3><button data-action="resume">Resume</button><button data-action="menu">Quit to Menu</button>`;
    else if (this.state === GameState.LevelComplete) this.menu.innerHTML = `<h3>Level Complete</h3><p>Score ${this.score.score.toLocaleString()}</p><p>Time ${this.elapsed.toFixed(1)}s / par ${levelConfig.parTimeSeconds}s</p><p>Press Enter for Next Level</p><button data-action="menu">Main Menu</button>`;
    else if (this.state === GameState.GameOver) this.menu.innerHTML = `<h3>Game Over</h3><p>Final score ${this.score.score.toLocaleString()}</p><button data-action="start">New Run</button><button data-action="menu">Main Menu</button>`;
    else this.menu.innerHTML = `<h3>Controls</h3><p>Arrow keys / WASD to move</p><p>P or Esc to pause · R restart · M mute</p>`;
  }
  private handleModalKeyDown(event: KeyboardEvent): void { if (event.key === 'Escape') { event.preventDefault(); if(this.resetMode)this.resetMode=null;this.hideOverlay();if(this.state===GameState.LevelComplete||this.state===GameState.GameOver)this.transition(GameState.MainMenu);this.updateStatus();return;} if(this.state===GameState.LevelComplete&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.startNextLevel();} else if(this.state===GameState.LevelComplete&&event.key.toLowerCase()==='r'){event.preventDefault();this.startLevel(this.level);} }
  private handleSelectorKeyDown(event: KeyboardEvent): void { if(this.state!==GameState.LevelSelect)return;const tile=(event.target as HTMLElement).closest<HTMLButtonElement>('.level-tile');if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.transition(GameState.MainMenu);this.updateStatus();return;}if(event.key==='PageUp'||event.key.toLowerCase()==='q'){event.preventDefault();event.stopPropagation();this.selectedWorld=clampWorld(this.selectedWorld-1);this.updateStatus();return;}if(event.key==='PageDown'||event.key.toLowerCase()==='e'){event.preventDefault();event.stopPropagation();this.selectedWorld=clampWorld(this.selectedWorld+1);this.updateStatus();return;}if(!tile||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();event.stopPropagation();const tiles=Array.from(this.menu.querySelectorAll<HTMLButtonElement>('.level-tile:not(:disabled)'));const index=tiles.indexOf(tile);const delta=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:event.key==='ArrowUp'?-5:5;tiles[Math.max(0,Math.min(tiles.length-1,index+delta))]?.focus(); }
  private menuButton(action: string, label: string): string { return `<button class="menu-button" data-action="${action}"><span class="menu-button__icon" aria-hidden="true">◇</span><span class="menu-button__label">${label}</span><span aria-hidden="true">›</span></button>`; }
  private volumeControl(setting: string, label: string, value: number): string { const percent = Math.round(value * 100); return `<label>${label}: <output data-audio-output="${setting}">${percent}%</output><input type="range" min="0" max="100" value="${percent}" data-audio-setting="${setting}" aria-label="${label}"></label>`; }
  private updateAudioLabels(): void { this.menu.querySelectorAll<HTMLInputElement>('[data-audio-setting]').forEach((input) => { const output = this.menu.querySelector<HTMLOutputElement>(`[data-audio-output="${input.dataset.audioSetting}"]`); if (output) output.value = `${input.value}%`; }); }
}
