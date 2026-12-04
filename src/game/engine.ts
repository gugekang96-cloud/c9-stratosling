import { SoundEngine } from './audio';
import { loadLeaderboard, saveLeaderboardEntry } from './leaderboard';
import {
  AIR_STEER_ACCEL,
  BLITZ_DURATION_SEC,
  CLUTCH_WINDOW_SEC,
  GRAVITY,
  MAX_FALL_SPEED,
  MAX_LATCH_RANGE,
  MAX_ORBIT_RADIUS,
  MIN_ORBIT_RADIUS,
  WORLD_WIDTH,
  calculateGrade,
  chooseOrbitDirection,
  computeReleaseVelocity,
  findBestAnchor,
  isPerfectTangent,
} from './physics';
import type {
  AnchorKind,
  FloatingText,
  GameMode,
  GamePhase,
  LeaderboardEntry,
  Particle,
  RunStats,
  Shard,
  SkyAnchor,
  SlipstreamGate,
  StormCell,
} from './types';

export interface HudCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onGameOver: (stats: RunStats, leaderboard: LeaderboardEntry[]) => void;
  onLeaderboardUpdate: (entries: LeaderboardEntry[]) => void;
}

export class StratoSlingEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound = new SoundEngine();
  private callbacks: HudCallbacks;

  public phase: GamePhase = 'menu';
  public mode: GameMode = 'blitz';

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;

  // Player state
  private px = WORLD_WIDTH / 2;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private trail: { x: number; y: number }[] = [];

  // Tether state
  private latchedAnchor: SkyAnchor | null = null;
  private previewAnchor: SkyAnchor | null = null;
  private orbitAngle = 0;
  private orbitRadius = 110;
  private angularVel = 0;

  // World & camera
  private cameraY = -360;
  private highestY = 0;
  private stormFloorY = 320;
  private generatedUpToY = 0;
  private nextId = 1;

  // Entities
  private anchors: SkyAnchor[] = [];
  private shards: Shard[] = [];
  private gates: SlipstreamGate[] = [];
  private storms: StormCell[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private stars: { x: number; y: number; r: number; a: number }[] = [];

  // Gameplay counters
  private timeLeft = BLITZ_DURATION_SEC;
  private clutchAnnounced = false;
  private score = 0;
  private combo = 1;
  private comboTimer = 0;
  private maxCombo = 1;
  private jetCharge = 0; // 0..100
  private overdriveTimer = 0;
  private invulnTimer = 0;
  private screenShake = 0;

  // Stats
  private perfectSlings = 0;
  private totalSlings = 0;
  private stormShatters = 0;
  private gatesCleared = 0;
  private shardsCollected = 0;

  // Input state
  private keys = new Set<string>();
  private pointerDown = false;
  private pointerX = WORLD_WIDTH / 2;
  private pointerActive = false;

  constructor(canvas: HTMLCanvasElement, callbacks: HudCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.initStars();
    this.resetWorld('blitz');
    this.phase = 'menu';
    this.bindEvents();
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * 680,
        r: 0.7 + Math.random() * 1.8,
        a: 0.2 + Math.random() * 0.7,
      });
    }
  }

  public startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
  }

  public toggleMute(): boolean {
    this.sound.muted = !this.sound.muted;
    return this.sound.muted;
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.callbacks.onLeaderboardUpdate(loadLeaderboard(mode));
  }

  public startRun(mode: GameMode = this.mode): void {
    this.mode = mode;
    this.resetWorld(mode);
    this.phase = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.sound.playRelease(true, 1);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.callbacks.onPhaseChange('paused');
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.callbacks.onPhaseChange('playing');
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.callbacks.onPhaseChange('menu');
    this.callbacks.onLeaderboardUpdate(loadLeaderboard(this.mode));
  }

  public submitScore(tag: string): LeaderboardEntry[] {
    const stats = this.buildStats();
    const updated = saveLeaderboardEntry({
      tag,
      score: stats.score,
      altitude: stats.altitudeMeters,
      grade: stats.grade,
      mode: stats.mode,
    });
    this.callbacks.onLeaderboardUpdate(updated);
    return updated;
  }

  private resetWorld(mode: GameMode): void {
    this.mode = mode;
    this.px = WORLD_WIDTH / 2;
    this.py = 0;
    this.vx = 0;
    this.vy = -660;
    this.trail = [];
    this.latchedAnchor = null;
    this.previewAnchor = null;
    this.cameraY = -360;
    this.highestY = 0;
    this.stormFloorY = 310;
    this.generatedUpToY = 0;
    this.anchors = [];
    this.shards = [];
    this.gates = [];
    this.storms = [];
    this.particles = [];
    this.texts = [];

    this.timeLeft = BLITZ_DURATION_SEC;
    this.clutchAnnounced = false;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.jetCharge = 35;
    this.overdriveTimer = 0;
    this.invulnTimer = 0.8;
    this.screenShake = 0;

    this.perfectSlings = 0;
    this.totalSlings = 0;
    this.stormShatters = 0;
    this.gatesCleared = 0;
    this.shardsCollected = 0;

    // Guaranteed welcoming opening anchor + shard arc for immediate 15s readability
    this.anchors.push({
      id: this.nextId++,
      x: WORLD_WIDTH / 2 + 75,
      y: -250,
      radius: 24,
      kind: 'standard',
      used: false,
      pulsePhase: 0,
      perfectSpread: 0.56,
    });
    for (let i = 0; i < 4; i++) {
      this.shards.push({
        id: this.nextId++,
        x: WORLD_WIDTH / 2 - 20 + i * 18,
        y: -360 - i * 48,
        collected: false,
        value: 50,
        bobPhase: i * 0.7,
      });
    }
    this.generatedUpToY = -360;
    this.generateSkyUpTo(-2600);
  }

  private generateSkyUpTo(targetY: number): void {
    while (this.generatedUpToY > targetY) {
      const altitudeM = Math.floor(Math.abs(this.generatedUpToY) / 10);
      const difficulty = Math.min(1, altitudeM / 2800);
      const stepY = 185 + Math.random() * 55;
      this.generatedUpToY -= stepY;

      const anchorX = 160 + Math.random() * (WORLD_WIDTH - 320);
      const roll = Math.random();
      let kind: AnchorKind = 'standard';
      if (roll > 0.82) kind = 'pulse';
      else if (roll > 0.62) kind = 'jetboost';

      this.anchors.push({
        id: this.nextId++,
        x: anchorX,
        y: this.generatedUpToY,
        radius: kind === 'standard' ? 22 : 25,
        kind,
        used: false,
        pulsePhase: Math.random() * Math.PI * 2,
        perfectSpread: Math.max(0.38, 0.54 - difficulty * 0.1),
      });

      // Spawn arc of C9 Shards guiding the slingshot path
      if (Math.random() < 0.78) {
        const count = 3 + Math.floor(Math.random() * 3);
        const dir = anchorX < WORLD_WIDTH / 2 ? 1 : -1;
        for (let i = 0; i < count; i++) {
          this.shards.push({
            id: this.nextId++,
            x: Math.max(90, Math.min(WORLD_WIDTH - 90, anchorX + dir * (40 + i * 26))),
            y: this.generatedUpToY - 65 - i * 44,
            collected: false,
            value: 50,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Slipstream Gate every ~3 layers
      if (Math.random() < 0.32) {
        this.gates.push({
          id: this.nextId++,
          x: 200 + Math.random() * (WORLD_WIDTH - 400),
          y: this.generatedUpToY - 95,
          width: 150,
          passed: false,
        });
      }

      // Storm Cells appear after 220m altitude
      if (altitudeM > 140 && Math.random() < 0.34 + difficulty * 0.25) {
        let sx = 120 + Math.random() * (WORLD_WIDTH - 240);
        if (Math.abs(sx - anchorX) < 130) {
          sx = anchorX < WORLD_WIDTH / 2 ? anchorX + 185 : anchorX - 185;
        }
        this.storms.push({
          id: this.nextId++,
          x: Math.max(90, Math.min(WORLD_WIDTH - 90, sx)),
          y: this.generatedUpToY - 40,
          radius: 30 + Math.random() * 12,
          vx: (Math.random() < 0.5 ? -1 : 1) * (35 + difficulty * 75),
          shattered: false,
          sparkPhase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        this.togglePause();
        return;
      }
      if (e.code === 'KeyR' && (this.phase === 'playing' || this.phase === 'gameover')) {
        if (document.activeElement?.tagName !== 'INPUT') {
          this.startRun(this.mode);
        }
        return;
      }
      if (e.code === 'KeyM' && document.activeElement?.tagName !== 'INPUT') {
        this.toggleMute();
        return;
      }
      if (this.phase !== 'playing') return;

      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (!wasDown && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
        this.attemptLatch();
      }
      if (!wasDown && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE')) {
        this.triggerOverdrive();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (this.phase === 'playing' && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
        if (!this.pointerDown) this.releaseLatch();
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.phase !== 'playing') return;
      if (e.button === 2) {
        this.triggerOverdrive();
        return;
      }
      this.pointerDown = true;
      this.pointerActive = true;
      this.updatePointerCoord(e.clientX);
      this.attemptLatch();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.pointerDown = false;
        if (this.phase === 'playing' && !this.keys.has('Space') && !this.keys.has('KeyW') && !this.keys.has('ArrowUp')) {
          this.releaseLatch();
        }
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      this.pointerActive = true;
      this.updatePointerCoord(e.clientX);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private updatePointerCoord(clientX: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width > 0) {
      this.pointerX = ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
    }
  }

  private attemptLatch(): void {
    if (this.latchedAnchor) return;
    const target = findBestAnchor({ x: this.px, y: this.py }, this.anchors, MAX_LATCH_RANGE);
    if (!target) return;

    this.latchedAnchor = target;
    const dx = this.px - target.x;
    const dy = this.py - target.y;
    this.orbitRadius = Math.max(MIN_ORBIT_RADIUS, Math.min(MAX_ORBIT_RADIUS, Math.hypot(dx, dy)));
    this.orbitAngle = Math.atan2(dy, dx);
    const dir = chooseOrbitDirection(this.px, target.x);
    const baseOmega = target.kind === 'jetboost' ? 6.1 : 4.9;
    this.angularVel = dir * baseOmega;
    this.sound.playLatch();
    this.spawnBurst(target.x, target.y, target.kind === 'jetboost' ? '#FF318C' : '#00AEEF', 10);
  }

  private releaseLatch(): void {
    if (!this.latchedAnchor) return;
    const anchor = this.latchedAnchor;
    this.latchedAnchor = null;
    this.totalSlings++;

    const perfect = isPerfectTangent(this.orbitAngle, this.angularVel, anchor.perfectSpread);
    const kindBoost = anchor.kind === 'jetboost' ? 1.28 : 1.05;
    const perfectBoost = perfect ? 1.22 : 0.96;
    const releaseVel = computeReleaseVelocity(
      this.orbitAngle,
      this.angularVel,
      this.orbitRadius,
      kindBoost * perfectBoost
    );

    this.vx = releaseVel.x;
    this.vy = releaseVel.y;

    const isClutch = this.mode === 'blitz' && this.timeLeft <= CLUTCH_WINDOW_SEC;
    const clutchMult = isClutch ? 2 : 1;

    if (perfect) {
      this.perfectSlings++;
      this.combo = Math.min(12, this.combo + 1);
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 5.0;
      const chargeGain = anchor.kind === 'jetboost' ? 38 : 24;
      this.jetCharge = Math.min(100, this.jetCharge + chargeGain);
      const pts = 250 * this.combo * clutchMult;
      this.score += pts;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);
      this.screenShake = Math.max(this.screenShake, 5);
      this.addFloatingText(this.px, this.py - 28, `PERFECT SLING! +${pts}`, '#FFD166', 1.25);
      this.spawnBurst(this.px, this.py, '#FFD166', 22);

      if (anchor.kind === 'pulse') {
        // Magnetic shard pull!
        for (const s of this.shards) {
          if (!s.collected && Math.hypot(s.x - anchor.x, s.y - anchor.y) < 340) {
            s.collected = true;
            this.shardsCollected++;
            this.score += s.value * this.combo * clutchMult;
            this.spawnBurst(s.x, s.y, '#00F5D4', 8);
          }
        }
        this.addFloatingText(anchor.x, anchor.y - 45, 'PULSE MAGNET!', '#00F5D4', 1.15);
      }
    } else {
      this.comboTimer = Math.max(this.comboTimer, 2.5);
      this.jetCharge = Math.min(100, this.jetCharge + (anchor.kind === 'jetboost' ? 18 : 10));
      const pts = 80 * this.combo * clutchMult;
      this.score += pts;
      this.spawnBurst(this.px, this.py, '#00AEEF', 10);
    }

    anchor.used = true;
    this.sound.playRelease(perfect, this.combo);
  }

  public triggerOverdrive(): void {
    if (this.phase !== 'playing' || this.jetCharge < 100 || this.overdriveTimer > 0) return;
    this.jetCharge = 0;
    this.overdriveTimer = 3.5;
    this.invulnTimer = 3.8;
    this.latchedAnchor = null;
    this.vy = -1020;
    this.screenShake = 11;
    this.sound.playOverdrive();
    this.addFloatingText(this.px, this.py - 36, 'JET-BURST OVERDRIVE!', '#FF318C', 1.45);
    this.spawnBurst(this.px, this.py, '#FF318C', 32);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.phase === 'menu') {
      // Gentle background parallax drift on menu screen
      this.cameraY -= 42 * dt;
      return;
    }
    if (this.phase !== 'playing') return;

    // Timer for Blitz mode
    if (this.mode === 'blitz') {
      this.timeLeft -= dt;
      if (this.timeLeft <= CLUTCH_WINDOW_SEC && !this.clutchAnnounced) {
        this.clutchAnnounced = true;
        this.sound.playClutchWarning();
        this.addFloatingText(this.px, this.py - 70, 'CLUTCH TIME! 2X SCORE', '#FF318C', 1.5);
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.finishRun();
        return;
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);

    // Overdrive boost physics
    if (this.overdriveTimer > 0) {
      this.overdriveTimer -= dt;
      this.vy = Math.min(this.vy, -860);
      this.spawnBurst(this.px, this.py + 14, Math.random() < 0.5 ? '#FF318C' : '#00AEEF', 2);
    }

    // Player movement
    if (this.latchedAnchor) {
      this.orbitAngle += this.angularVel * dt;
      // Gently reel in slightly for snappy whip feel
      this.orbitRadius = Math.max(MIN_ORBIT_RADIUS + 8, this.orbitRadius - 24 * dt);
      this.px = this.latchedAnchor.x + Math.cos(this.orbitAngle) * this.orbitRadius;
      this.py = this.latchedAnchor.y + Math.sin(this.orbitAngle) * this.orbitRadius;
      this.vx = -Math.sin(this.orbitAngle) * this.angularVel * this.orbitRadius;
      this.vy = Math.cos(this.orbitAngle) * this.angularVel * this.orbitRadius;
    } else {
      // Air steering via keyboard or gentle mouse assist
      let steer = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;

      if (steer !== 0) {
        this.vx += steer * AIR_STEER_ACCEL * dt;
      } else if (this.pointerActive) {
        const diff = this.pointerX - this.px;
        this.vx += Math.max(-1, Math.min(1, diff / 220)) * AIR_STEER_ACCEL * 0.45 * dt;
      }
      this.vx *= Math.pow(0.985, dt * 60);
      this.vx = Math.max(-620, Math.min(620, this.vx));

      if (this.overdriveTimer <= 0) {
        this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
      }

      this.px += this.vx * dt;
      this.py += this.vy * dt;

      // Soft aerodynamic wall bounce
      if (this.px < 26) {
        this.px = 26;
        this.vx = Math.abs(this.vx) * 0.75;
      } else if (this.px > WORLD_WIDTH - 26) {
        this.px = WORLD_WIDTH - 26;
        this.vx = -Math.abs(this.vx) * 0.75;
      }
    }

    // Record ribbon trail
    this.trail.push({ x: this.px, y: this.py });
    if (this.trail.length > 26) this.trail.shift();

    // Altitude tracking & altitude points
    if (this.py < this.highestY) {
      const gainedPx = this.highestY - this.py;
      this.highestY = this.py;
      const clutchMult = this.mode === 'blitz' && this.timeLeft <= CLUTCH_WINDOW_SEC ? 2 : 1;
      this.score += Math.floor(gainedPx * 0.35 * clutchMult);
    }

    // Smooth upward-biased camera
    const targetCamY = this.py - 360;
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 7.5);

    // Rising storm floor
    const desiredFloorY = this.highestY + 520;
    this.stormFloorY = Math.min(this.stormFloorY, desiredFloorY);
    if (this.py > this.stormFloorY) {
      if (this.mode === 'endless') {
        this.sound.playHit();
        this.finishRun();
        return;
      } else {
        // Expo Blitz friendly Emergency Updraft bounce (breaks combo, keeps 90s run flowing)
        this.latchedAnchor = null;
        this.py = this.stormFloorY - 12;
        this.vy = -780;
        this.combo = 1;
        this.comboTimer = 0;
        this.screenShake = 8;
        this.sound.playHit();
        this.addFloatingText(this.px, this.py - 24, 'EMERGENCY UPDRAFT! COMBO RESET', '#FF6B6B', 1.1);
        this.spawnBurst(this.px, this.py, '#00AEEF', 18);
      }
    }

    // Stream sky layers ahead & prune far-below entities
    this.generateSkyUpTo(this.cameraY - 1400);
    const pruneY = this.cameraY + 1100;
    this.anchors = this.anchors.filter((a) => a.y < pruneY);
    this.shards = this.shards.filter((s) => !s.collected && s.y < pruneY);
    this.gates = this.gates.filter((g) => g.y < pruneY);
    this.storms = this.storms.filter((s) => !s.shattered && s.y < pruneY);

    // Preview nearest lock-on anchor
    this.previewAnchor = this.latchedAnchor
      ? null
      : findBestAnchor({ x: this.px, y: this.py }, this.anchors, MAX_LATCH_RANGE);

    const clutchMult = this.mode === 'blitz' && this.timeLeft <= CLUTCH_WINDOW_SEC ? 2 : 1;

    // Shard pickups
    for (const s of this.shards) {
      if (s.collected) continue;
      if (Math.hypot(this.px - s.x, this.py - s.y) < 34) {
        s.collected = true;
        this.shardsCollected++;
        const pts = s.value * this.combo * clutchMult;
        this.score += pts;
        this.jetCharge = Math.min(100, this.jetCharge + 5);
        this.comboTimer = Math.max(this.comboTimer, 3.2);
        this.sound.playShard(this.combo);
        this.spawnBurst(s.x, s.y, '#00F5D4', 8);
      }
    }

    // Slipstream gates
    for (const g of this.gates) {
      if (g.passed) continue;
      if (Math.abs(this.py - g.y) < 28 && Math.abs(this.px - g.x) < g.width / 2) {
        g.passed = true;
        this.gatesCleared++;
        this.vy = Math.min(this.vy, -760);
        this.combo = Math.min(12, this.combo + 1);
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.comboTimer = 5.0;
        const pts = 300 * this.combo * clutchMult;
        this.score += pts;
        this.jetCharge = Math.min(100, this.jetCharge + 18);
        this.sound.playGate();
        this.addFloatingText(g.x, g.y - 20, `SLIPSTREAM +${pts}`, '#00F5D4', 1.2);
        this.spawnBurst(g.x, g.y, '#00F5D4', 18);
      }
    }

    // Storm cells
    for (const st of this.storms) {
      if (st.shattered) continue;
      st.x += st.vx * dt;
      if (st.x < 70 || st.x > WORLD_WIDTH - 70) st.vx *= -1;
      st.sparkPhase += dt * 6;

      if (Math.hypot(this.px - st.x, this.py - st.y) < st.radius + 18) {
        if (this.overdriveTimer > 0) {
          st.shattered = true;
          this.stormShatters++;
          const pts = 500 * this.combo * clutchMult;
          this.score += pts;
          this.screenShake = 9;
          this.sound.playShatter();
          this.addFloatingText(st.x, st.y - 16, `STORM SHATTER! +${pts}`, '#FF318C', 1.3);
          this.spawnBurst(st.x, st.y, '#FF318C', 26);
        } else if (this.invulnTimer <= 0) {
          if (this.mode === 'endless') {
            this.sound.playHit();
            this.finishRun();
            return;
          }
          this.invulnTimer = 1.1;
          this.latchedAnchor = null;
          this.combo = 1;
          this.comboTimer = 0;
          this.vx = (this.px < st.x ? -1 : 1) * 320;
          this.vy = -220;
          this.screenShake = 10;
          this.sound.playHit();
          this.addFloatingText(st.x, st.y - 16, 'STATIC HIT! COMBO LOST', '#FF595E', 1.15);
          this.spawnBurst(st.x, st.y, '#FF595E', 18);
        }
      }
    }

    // Update particles & floating texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y -= 52 * dt;
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private buildStats(): RunStats {
    const altitudeMeters = Math.floor(Math.abs(this.highestY) / 10);
    return {
      score: Math.floor(this.score),
      altitudeMeters,
      maxCombo: this.maxCombo,
      perfectSlings: this.perfectSlings,
      totalSlings: this.totalSlings,
      stormShatters: this.stormShatters,
      gatesCleared: this.gatesCleared,
      shardsCollected: this.shardsCollected,
      grade: calculateGrade(this.score),
      mode: this.mode,
    };
  }

  private finishRun(): void {
    this.phase = 'gameover';
    this.sound.playFinish();
    const stats = this.buildStats();
    const board = loadLeaderboard(this.mode);
    this.callbacks.onPhaseChange('gameover');
    this.callbacks.onGameOver(stats, board);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 280;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2.2 + Math.random() * 3.8,
        color,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.texts.push({ x, y, text, color, life: 1.05, maxLife: 1.05, scale });
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const altitudeM = Math.floor(Math.abs(this.highestY) / 10);

    // Altitude-reactive stratosphere gradient
    const skyRatio = Math.min(1, altitudeM / 3500);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, skyRatio > 0.6 ? '#0C0824' : '#050D1E');
    grad.addColorStop(0.55, skyRatio > 0.6 ? '#141B4D' : '#0A2347');
    grad.addColorStop(1, '#083358');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle parallax stars & geometric grid lines
    ctx.save();
    for (const s of this.stars) {
      const sy = ((s.y - this.cameraY * 0.15) % h + h) % h;
      ctx.fillStyle = `rgba(210, 240, 255, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0, 174, 239, 0.06)';
    ctx.lineWidth = 1;
    const gridSpacing = 80;
    const offsetY = ((-this.cameraY * 0.45) % gridSpacing + gridSpacing) % gridSpacing;
    for (let y = offsetY; y < h; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // World space transform with screen shake
    ctx.save();
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 1.4 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 1.4 : 0;
    ctx.translate(shakeX, -this.cameraY + shakeY);

    // Rising storm floor glow
    const floorGrad = ctx.createLinearGradient(0, this.stormFloorY - 40, 0, this.stormFloorY + 140);
    floorGrad.addColorStop(0, 'rgba(255, 49, 140, 0)');
    floorGrad.addColorStop(0.4, 'rgba(255, 49, 140, 0.25)');
    floorGrad.addColorStop(1, 'rgba(255, 49, 140, 0.72)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, this.stormFloorY - 40, w, 180);

    // Draw Slipstream Gates
    for (const g of this.gates) {
      ctx.save();
      ctx.strokeStyle = g.passed ? 'rgba(0, 245, 212, 0.22)' : '#00F5D4';
      ctx.lineWidth = g.passed ? 2 : 4;
      ctx.shadowBlur = g.passed ? 0 : 14;
      ctx.shadowColor = '#00F5D4';
      ctx.beginPath();
      ctx.moveTo(g.x - g.width / 2, g.y);
      ctx.lineTo(g.x + g.width / 2, g.y);
      ctx.stroke();
      // Pylons
      ctx.fillStyle = g.passed ? 'rgba(0,245,212,0.3)' : '#00F5D4';
      ctx.fillRect(g.x - g.width / 2 - 6, g.y - 10, 12, 20);
      ctx.fillRect(g.x + g.width / 2 - 6, g.y - 10, 12, 20);
      ctx.restore();
    }

    // Draw Shards
    for (const s of this.shards) {
      if (s.collected) continue;
      const bob = Math.sin(this.elapsed * 4.5 + s.bobPhase) * 5;
      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#00F5D4';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#00F5D4';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    // Draw Storm Cells
    for (const st of this.storms) {
      if (st.shattered) continue;
      ctx.save();
      ctx.translate(st.x, st.y);
      const vulnerable = this.overdriveTimer > 0;
      ctx.fillStyle = vulnerable ? 'rgba(255, 176, 0, 0.22)' : 'rgba(255, 59, 92, 0.25)';
      ctx.strokeStyle = vulnerable ? '#FFB000' : '#FF3B5C';
      ctx.lineWidth = 3;
      ctx.shadowBlur = 16;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      const spikes = 10;
      for (let i = 0; i <= spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 + st.sparkPhase * 0.2;
        const r = st.radius + (i % 2 === 0 ? 6 : -5);
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Sky-Anchors
    for (const a of this.anchors) {
      const isLatched = this.latchedAnchor?.id === a.id;
      const isPreview = this.previewAnchor?.id === a.id;
      const baseColor =
        a.kind === 'jetboost' ? '#FF318C' : a.kind === 'pulse' ? '#FFD166' : '#00AEEF';

      ctx.save();
      ctx.translate(a.x, a.y);

      // Outer pulse ring
      const pulse = 1 + Math.sin(this.elapsed * 4 + a.pulsePhase) * 0.08;
      ctx.strokeStyle = isLatched ? '#FFD166' : baseColor;
      ctx.lineWidth = isLatched ? 4 : isPreview ? 3.5 : 2.2;
      ctx.shadowBlur = isLatched || isPreview ? 18 : 8;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Core node
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Golden tangent indicator ring while latched
      if (isLatched) {
        const dir = this.angularVel >= 0 ? 1 : -1;
        const perfectOrbitCenter = dir > 0 ? Math.PI : 0;
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          this.orbitRadius,
          perfectOrbitCenter - a.perfectSpread,
          perfectOrbitCenter + a.perfectSpread
        );
        ctx.stroke();
      } else if (isPreview) {
        // Lock-on dashed reticle
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(0, 245, 212, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, a.radius + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Diegetic onboarding cue on first 2 slings
    if (this.phase === 'playing' && this.totalSlings < 2 && this.anchors.length > 0) {
      const target = this.latchedAnchor || this.previewAnchor || this.anchors[0];
      if (target) {
        ctx.save();
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = this.latchedAnchor ? '#FFD166' : '#FFFFFF';
        const hint = this.latchedAnchor
          ? 'RELEASE ON GOLD ARC TO SLING UP!'
          : 'HOLD SPACE / CLICK TO LATCH!';
        ctx.fillText(hint, target.x, target.y - 46);
        ctx.restore();
      }
    }

    // Preview dotted tether line
    if (this.phase === 'playing' && !this.latchedAnchor && this.previewAnchor) {
      ctx.save();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(0, 174, 239, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py);
      ctx.lineTo(this.previewAnchor.x, this.previewAnchor.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Active energy tether
    if (this.latchedAnchor) {
      const perfectNow = isPerfectTangent(
        this.orbitAngle,
        this.angularVel,
        this.latchedAnchor.perfectSpread
      );
      ctx.save();
      ctx.strokeStyle = perfectNow ? '#FFD166' : '#00AEEF';
      ctx.lineWidth = perfectNow ? 5 : 3.5;
      ctx.shadowBlur = perfectNow ? 20 : 12;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py);
      ctx.lineTo(this.latchedAnchor.x, this.latchedAnchor.y);
      ctx.stroke();
      ctx.restore();
    }

    // Player ribbon trail
    if (this.phase !== 'menu' && this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const alpha = (i / this.trail.length) * 0.6;
        ctx.strokeStyle =
          this.overdriveTimer > 0
            ? `rgba(255, 49, 140, ${alpha})`
            : `rgba(0, 174, 239, ${alpha})`;
        ctx.lineWidth = (i / this.trail.length) * 9;
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
        ctx.stroke();
      }
    }

    // Player Aero-Core Craft
    if (this.phase !== 'menu') {
      ctx.save();
      ctx.translate(this.px, this.py);
      const heading = Math.atan2(this.vy, this.vx) + Math.PI / 2;
      ctx.rotate(heading);

      if (this.overdriveTimer > 0) {
        ctx.strokeStyle = '#FF318C';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 22;
        ctx.shadowColor = '#FF318C';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = this.overdriveTimer > 0 ? '#FF318C' : '#00AEEF';
      ctx.shadowBlur = 16;
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 14);
      ctx.lineTo(0, 8);
      ctx.lineTo(-14, 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(5, 6);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating combat/score callouts
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = `800 ${Math.round(16 * t.scale)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    ctx.restore(); // exit world space

    // Broadcast HUD overlay (rendered crisply on Canvas for 15-second video readability!)
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.renderHud(ctx, w, altitudeM);
    }
  }

  private renderHud(ctx: CanvasRenderingContext2D, w: number, altitudeM: number): void {
    ctx.save();
    // Top translucent broadcast bar
    ctx.fillStyle = 'rgba(5, 13, 30, 0.72)';
    ctx.fillRect(14, 12, w - 28, 64);
    ctx.strokeStyle = 'rgba(0, 174, 239, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 12, w - 28, 64);

    // Score (Left)
    ctx.fillStyle = '#8FB8DE';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 30, 31);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 28px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(Math.floor(this.score).toLocaleString(), 30, 61);

    // Combo Badge
    if (this.combo > 1) {
      ctx.fillStyle = '#FFD166';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillText(`x${this.combo} COMBO`, 215, 58);
      // Combo decay bar
      ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
      ctx.fillRect(215, 64, 108, 4);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(215, 64, 108 * Math.min(1, this.comboTimer / 5), 4);
    }

    // Center Timer / Mode
    ctx.textAlign = 'center';
    const isClutch = this.mode === 'blitz' && this.timeLeft <= CLUTCH_WINDOW_SEC;
    ctx.fillStyle = isClutch ? '#FF318C' : '#8FB8DE';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(
      this.mode === 'blitz' ? (isClutch ? 'CLUTCH TIME • 2X SCORE' : 'EXPO BLITZ') : 'ENDLESS CLUTCH',
      w / 2,
      31
    );
    ctx.fillStyle = isClutch ? '#FF318C' : '#00AEEF';
    ctx.font = '900 30px ui-monospace, SFMono-Regular, monospace';
    if (this.mode === 'blitz') {
      const mins = Math.floor(this.timeLeft / 60);
      const secs = Math.floor(this.timeLeft % 60);
      const tenths = Math.floor((this.timeLeft % 1) * 10);
      const formatted =
        this.timeLeft <= 10
          ? `${secs.toString().padStart(2, '0')}.${tenths}`
          : `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      ctx.fillText(formatted, w / 2, 62);
    } else {
      ctx.fillText('1-LIFE', w / 2, 62);
    }

    // Right: Altitude & Jet-Burst Bar
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8FB8DE';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(`ALTITUDE ${altitudeM.toLocaleString()}m`, w - 30, 31);

    const barW = 190;
    const barX = w - 30 - barW;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(barX, 42, barW, 18);
    const ready = this.jetCharge >= 100;
    const active = this.overdriveTimer > 0;
    ctx.fillStyle = active ? '#FF318C' : ready ? '#FFD166' : '#00AEEF';
    const fillRatio = active ? this.overdriveTimer / 3.5 : this.jetCharge / 100;
    ctx.fillRect(barX, 42, barW * fillRatio, 18);
    ctx.strokeStyle = ready || active ? '#FFFFFF' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, 42, barW, 18);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#050D1E';
    ctx.font = '900 11px system-ui, sans-serif';
    const label = active
      ? 'OVERDRIVE ACTIVE!'
      : ready
      ? 'JET-BURST READY [SHIFT / R-CLICK]'
      : `JET-BURST ${Math.floor(this.jetCharge)}%`;
    ctx.fillStyle = fillRatio > 0.45 ? '#050D1E' : '#FFFFFF';
    ctx.fillText(label, barX + barW / 2, 55);
    ctx.restore();
  }
}
