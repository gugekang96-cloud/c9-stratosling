import { describe, expect, it } from 'vitest';
import {
  calculateGrade,
  chooseOrbitDirection,
  computeReleaseVelocity,
  findBestAnchor,
  isPerfectTangent,
} from '../src/game/physics';
import type { SkyAnchor } from '../src/game/types';

describe('C9 StratoSling physics core', () => {
  it('chooses upward-sweeping orbit direction based on approach side', () => {
    expect(chooseOrbitDirection(200, 350)).toBe(1);
    expect(chooseOrbitDirection(500, 350)).toBe(-1);
  });

  it('detects golden perfect upward tangent release accurately', () => {
    // Player on left of anchor (angle = PI), spinning clockwise (+1) -> tangent is -PI/2 (straight up!)
    expect(isPerfectTangent(Math.PI, 4.5, 0.45)).toBe(true);
    // Player on right of anchor (angle = 0), spinning counter-clockwise (-1) -> tangent is -PI/2 (straight up!)
    expect(isPerfectTangent(0, -4.5, 0.45)).toBe(true);
    // Player at bottom (angle = PI/2), spinning clockwise (+1) -> tangent is PI (left, not up)
    expect(isPerfectTangent(Math.PI / 2, 4.5, 0.45)).toBe(false);
  });

  it('launches strictly upward when releasing at the perfect tangent', () => {
    const v = computeReleaseVelocity(Math.PI, 5.0, 120, 1.25);
    expect(Math.abs(v.x)).toBeLessThan(1e-3);
    expect(v.y).toBeLessThan(-600);
  });

  it('prioritizes sky anchors above the player within latch range', () => {
    const anchors: SkyAnchor[] = [
      { id: 1, x: 400, y: 600, radius: 22, kind: 'standard', used: false, pulsePhase: 0, perfectSpread: 0.45 },
      { id: 2, x: 410, y: 340, radius: 22, kind: 'jetboost', used: false, pulsePhase: 0, perfectSpread: 0.45 },
    ];
    const best = findBestAnchor({ x: 400, y: 480 }, anchors);
    expect(best?.id).toBe(2);
  });

  it('assigns broadcast ranks correctly', () => {
    expect(calculateGrade(50000)).toBe('S+');
    expect(calculateGrade(32000)).toBe('S');
    expect(calculateGrade(20000)).toBe('A');
    expect(calculateGrade(10000)).toBe('B');
    expect(calculateGrade(4000)).toBe('C');
  });
});
