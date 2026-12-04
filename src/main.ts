import './style.css';
import { StratoSlingEngine } from './game/engine';
import { loadLeaderboard } from './game/leaderboard';
import type { GameMode, LeaderboardEntry, RunStats } from './game/types';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const menuOverlay = document.getElementById('menu-overlay') as HTMLDivElement;
const pauseOverlay = document.getElementById('pause-overlay') as HTMLDivElement;
const gameoverOverlay = document.getElementById('gameover-overlay') as HTMLDivElement;
const boardList = document.getElementById('board-list') as HTMLUListElement;

const btnBlitz = document.getElementById('mode-blitz') as HTMLButtonElement;
const btnEndless = document.getElementById('mode-endless') as HTMLButtonElement;
const btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
const btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
const btnPauseMenu = document.getElementById('btn-pause-menu') as HTMLButtonElement;
const btnRematch = document.getElementById('btn-rematch') as HTMLButtonElement;
const btnOverMenu = document.getElementById('btn-over-menu') as HTMLButtonElement;
const btnSaveScore = document.getElementById('btn-save-score') as HTMLButtonElement;
const tagInput = document.getElementById('tag-input') as HTMLInputElement;

const goGrade = document.getElementById('go-grade') as HTMLDivElement;
const goScore = document.getElementById('go-score') as HTMLDivElement;
const goAlt = document.getElementById('go-alt') as HTMLDivElement;
const goCombo = document.getElementById('go-combo') as HTMLDivElement;
const goPerfect = document.getElementById('go-perfect') as HTMLDivElement;
const goShatter = document.getElementById('go-shatter') as HTMLDivElement;
const goGates = document.getElementById('go-gates') as HTMLDivElement;

function renderLeaderboard(entries: LeaderboardEntry[]): void {
  boardList.innerHTML = entries
    .map(
      (e, idx) => `
      <li class="board-row ${e.isPlayer ? 'highlight' : ''}">
        <span class="rank-num">#${idx + 1}</span>
        <strong>${e.tag}</strong>
        <span>${e.score.toLocaleString()}</span>
        <span class="grade-pill">${e.grade}</span>
      </li>`
    )
    .join('');
}

let scoreSubmitted = false;

const engine = new StratoSlingEngine(canvas, {
  onPhaseChange: (phase) => {
    menuOverlay.classList.toggle('hidden', phase !== 'menu');
    pauseOverlay.classList.toggle('hidden', phase !== 'paused');
    gameoverOverlay.classList.toggle('hidden', phase !== 'gameover');
  },
  onGameOver: (stats: RunStats, board: LeaderboardEntry[]) => {
    scoreSubmitted = false;
    btnSaveScore.disabled = false;
    btnSaveScore.textContent = 'POST SCORE';
    goGrade.textContent = stats.grade;
    goScore.textContent = stats.score.toLocaleString();
    goAlt.textContent = `${stats.altitudeMeters.toLocaleString()}m`;
    goCombo.textContent = `x${stats.maxCombo}`;
    const pct = stats.totalSlings > 0 ? Math.round((stats.perfectSlings / stats.totalSlings) * 100) : 0;
    goPerfect.textContent = `${pct}%`;
    goShatter.textContent = String(stats.stormShatters);
    goGates.textContent = String(stats.gatesCleared);
    renderLeaderboard(board);
  },
  onLeaderboardUpdate: renderLeaderboard,
});

function selectMode(mode: GameMode): void {
  engine.setMode(mode);
  btnBlitz.classList.toggle('active', mode === 'blitz');
  btnEndless.classList.toggle('active', mode === 'endless');
}

btnBlitz.addEventListener('click', () => selectMode('blitz'));
btnEndless.addEventListener('click', () => selectMode('endless'));
btnPlay.addEventListener('click', () => engine.startRun());
btnResume.addEventListener('click', () => engine.togglePause());
btnPauseMenu.addEventListener('click', () => engine.returnToMenu());
btnRematch.addEventListener('click', () => engine.startRun());
btnOverMenu.addEventListener('click', () => engine.returnToMenu());
btnSaveScore.addEventListener('click', () => {
  if (scoreSubmitted) return;
  scoreSubmitted = true;
  engine.submitScore(tagInput.value || 'PILOT');
  btnSaveScore.disabled = true;
  btnSaveScore.textContent = 'SAVED!';
});

renderLeaderboard(loadLeaderboard('blitz'));
engine.startLoop();
