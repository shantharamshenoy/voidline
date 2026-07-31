import './styles/reset.css';
import './styles/variables.css';
import './styles/layout.css';
import './styles/game.css';
import { Game } from './game/Game';

const app = document.querySelector('#app');
if (app) {
  app.innerHTML = `
    <div class="app-shell app">
      <header class="topbar app__header">
        <h1>Voidline</h1>
        <p>Capture territory, survive the grid, and clear the circuit.</p>
      </header>
      <main class="game-layout">
        <section class="game-stage" aria-labelledby="current-level-title">
          <header class="game-stage__header">
            <div class="game-stage__ornament" aria-hidden="true"></div>
            <div class="game-stage__title-group"><h2 id="current-level-title" class="game-stage__title">LEVEL 1 — FIRST CUT</h2><p id="current-level-subtitle" class="game-stage__subtitle" hidden></p></div>
            <div class="game-stage__ornament game-stage__ornament--reverse" aria-hidden="true"></div>
          </header>
          <div class="game-board-shell game-shell">
            <canvas id="game-canvas"></canvas>
            <div id="game-overlay" class="game-overlay" hidden></div>
          </div>
        </section>
        <aside class="hud-panel sidebar">
          <div id="status" class="status-card"></div>
          <div id="menu" class="menu-card"></div>
        </aside>
      </main>
    </div>
  `;
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const status = document.getElementById('status') as HTMLDivElement;
const menu = document.getElementById('menu') as HTMLDivElement;

const game = new Game(canvas, status, menu);
game.start();
