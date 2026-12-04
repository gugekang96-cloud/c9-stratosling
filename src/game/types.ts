export type GameMode = 'blitz' | 'endless';
export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';
export type AnchorKind = 'standard' | 'jetboost' | 'pulse';

export interface Vec2 {
  x: number;
  y: number;
}

export interface SkyAnchor {
  id: number;
  x: number;
  y: number;
  radius: number;
  kind: AnchorKind;
  used: boolean;
  pulsePhase: number;
  /** Optimal upward release angle window (radians around -PI/2) */
  perfectSpread: number;
}

export interface Shard {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  value: number;
  bobPhase: number;
}

export interface SlipstreamGate {
  id: number;
  x: number;
  y: number;
  width: number;
  passed: boolean;
}

export interface StormCell {
  id: number;
  x: number;
  y: number;
  radius: number;
  vx: number;
  shattered: boolean;
  sparkPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface LeaderboardEntry {
  tag: string;
  score: number;
  altitude: number;
  grade: string;
  mode: GameMode;
  isPlayer?: boolean;
}

export interface RunStats {
  score: number;
  altitudeMeters: number;
  maxCombo: number;
  perfectSlings: number;
  totalSlings: number;
  stormShatters: number;
  gatesCleared: number;
  shardsCollected: number;
  grade: string;
  mode: GameMode;
}
