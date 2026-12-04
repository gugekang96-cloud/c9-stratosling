import type { SkyAnchor, Vec2 } from './types';

export const WORLD_WIDTH = 960;
export const GRAVITY = 720;
export const MAX_FALL_SPEED = 780;
export const AIR_STEER_ACCEL = 980;
export const MAX_LATCH_RANGE = 310;
export const MIN_ORBIT_RADIUS = 56;
export const MAX_ORBIT_RADIUS = 230;
export const CLUTCH_WINDOW_SEC = 15;
export const BLITZ_DURATION_SEC = 90;

/**
 * Normalize an angle to [-PI, PI].
 */
export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Computes the tangential release velocity vector when orbiting an anchor.
 * @param orbitAngle current angle from anchor to player
 * @param angularVelocity signed angular velocity (rad/s)
 * @param orbitRadius distance from anchor
 * @param boostMultiplier multiplier for standard/jetboost/perfect release
 */
export function computeReleaseVelocity(
  orbitAngle: number,
  angularVelocity: number,
  orbitRadius: number,
  boostMultiplier: number
): Vec2 {
  const dir = angularVelocity >= 0 ? 1 : -1;
  const tangentAngle = orbitAngle + dir * (Math.PI / 2);
  const tangentialSpeed = Math.max(540, Math.min(980, Math.abs(angularVelocity) * orbitRadius * 1.18));
  const speed = tangentialSpeed * boostMultiplier;
  return {
    x: Math.cos(tangentAngle) * speed,
    y: Math.sin(tangentAngle) * speed,
  };
}

/**
 * Checks whether the current tangential launch direction falls within
 * the upward "Golden Perfect Release" window centered on straight up (-PI/2).
 */
export function isPerfectTangent(
  orbitAngle: number,
  angularVelocity: number,
  spreadRad: number
): boolean {
  const dir = angularVelocity >= 0 ? 1 : -1;
  const tangentAngle = normalizeAngle(orbitAngle + dir * (Math.PI / 2));
  const diffFromUp = Math.abs(normalizeAngle(tangentAngle - (-Math.PI / 2)));
  return diffFromUp <= spreadRad;
}

/**
 * Picks the smartest spin direction (+1 clockwise in screen space, -1 counter-clockwise)
 * so latching onto an anchor naturally carries the player upward.
 */
export function chooseOrbitDirection(playerX: number, anchorX: number): 1 | -1 {
  // In canvas coords (+Y down):
  // If player is to the left of anchor, clockwise (+1) sweeps UP on the left side?
  // Wait: left of anchor is angle PI. +1 increases angle toward 3PI/2 (-PI/2, top)!
  // Right of anchor is angle 0. -1 decreases angle toward -PI/2 (top)!
  return playerX <= anchorX ? 1 : -1;
}

/**
 * Selects the best Sky-Anchor within latch range, prioritizing anchors slightly above the player.
 */
export function findBestAnchor(
  playerPos: Vec2,
  anchors: SkyAnchor[],
  maxRange: number = MAX_LATCH_RANGE
): SkyAnchor | null {
  let best: SkyAnchor | null = null;
  let bestScore = Infinity;

  for (const anchor of anchors) {
    const dx = anchor.x - playerPos.x;
    const dy = anchor.y - playerPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRange || dist < 24) continue;
    // Prefer anchors above the player (dy < 0)
    const verticalBias = dy < 40 ? 0.78 : 1.35;
    const score = dist * verticalBias;
    if (score < bestScore) {
      bestScore = score;
      best = anchor;
    }
  }
  return best;
}

/**
 * Calculates arcade broadcast grade from final run score.
 */
export function calculateGrade(score: number): string {
  if (score >= 45000) return 'S+';
  if (score >= 30000) return 'S';
  if (score >= 18000) return 'A';
  if (score >= 9000) return 'B';
  return 'C';
}
