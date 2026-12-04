import type { GameMode, LeaderboardEntry } from './types';

const STORAGE_KEY = 'c9_stratosling_leaderboard_v1';

const DEFAULT_ENTRIES: LeaderboardEntry[] = [
  { tag: 'C9_STRATO', score: 38400, altitude: 4280, grade: 'S', mode: 'blitz' },
  { tag: 'JUNIE_AI', score: 29150, altitude: 3410, grade: 'A', mode: 'blitz' },
  { tag: 'JET_PILOT', score: 21800, altitude: 2790, grade: 'A', mode: 'blitz' },
  { tag: 'SKY_LIMIT', score: 15200, altitude: 2050, grade: 'B', mode: 'blitz' },
  { tag: 'CLOUD_99', score: 9600, altitude: 1420, grade: 'B', mode: 'blitz' },
  { tag: 'C9_CLUTCH', score: 31200, altitude: 3850, grade: 'S', mode: 'endless' },
  { tag: 'JB_AIR', score: 19400, altitude: 2490, grade: 'A', mode: 'endless' },
];

export function loadLeaderboard(mode: GameMode): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const all: LeaderboardEntry[] = raw ? JSON.parse(raw) : DEFAULT_ENTRIES;
    const filtered = all.filter((e) => e.mode === mode);
    if (filtered.length === 0) {
      return DEFAULT_ENTRIES.filter((e) => e.mode === mode);
    }
    return filtered.sort((a, b) => b.score - a.score).slice(0, 8);
  } catch {
    return DEFAULT_ENTRIES.filter((e) => e.mode === mode);
  }
}

export function saveLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  let all: LeaderboardEntry[] = [...DEFAULT_ENTRIES];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      all = JSON.parse(raw);
    }
  } catch {
    // Fallback to defaults
  }
  const cleanTag = entry.tag.trim().toUpperCase().slice(0, 10) || 'PILOT';
  all.push({ ...entry, tag: cleanTag, isPlayer: true });
  const sameMode = all
    .filter((e) => e.mode === entry.mode)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  const otherMode = all.filter((e) => e.mode !== entry.mode);
  const merged = [...sameMode, ...otherMode];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
  return sameMode.slice(0, 8);
}
