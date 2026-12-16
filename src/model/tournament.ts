import { FormatSpec, TENNESSEE_SPEC, spec, specOf } from "./formatSpec";
import {
  Duel,
  FormatId,
  Match,
  MatchType,
  Player,
  RoundClock,
  RoundNo,
  Settings,
  Team,
  TeamCount,
  TournamentState,
} from "./types";

export const DEFAULT_SETTINGS: Settings = {
  format: "tennessee",
  title: "Padel Team Challenge",
  subtitle: "4PADEL Berlin",
  date: "Saturday, 31.10.2026",
  teamCount: 8,
  courts: [2, 3, 4, 5],
  logo: null,
  matchMinutes: [...TENNESSEE_SPEC.defaultMatchMinutes],
  schedule: structuredClone(TENNESSEE_SPEC.defaultSchedule),
};

/** Two teams per duel, one duel per court. */
export const courtCount = (teamCount: number): number => Math.floor(teamCount / 2);

export function createTeam(id: number): Team {
  const players: Player[] = [
    { id: `t${id}p1`, name: "Woman 1", gender: "F" },
    { id: `t${id}p2`, name: "Woman 2", gender: "F" },
    { id: `t${id}p3`, name: "Man 1", gender: "M" },
    { id: `t${id}p4`, name: "Man 2", gender: "M" },
  ];
  return { id, name: `Team ${id}`, players };
}

export function createTeams(count: TeamCount): Team[] {
  return Array.from({ length: count }, (_, i) => createTeam(i + 1));
}

/** Court numbers for `count` courts: keeps the ones already chosen, numbers the rest on. */
export function fitCourts(courts: number[], count: number): number[] {
  const out = courts.slice(0, count);
  while (out.length < count) out.push((out[out.length - 1] ?? 1) + 1);
  return out;
}

export function emptyMatches(types: readonly MatchType[] = TENNESSEE_SPEC.matchTypes): Match[] {
  return types.map((type) => ({
    type,
    score: { a: 0, b: 0 },
    closed: false,
  }));
}

function emptyDuel(round: RoundNo, courtIndex: number, types: readonly MatchType[]): Duel {
  return {
    id: `r${round}c${courtIndex}`,
    round,
    courtIndex,
    teamA: null,
    teamB: null,
    matches: emptyMatches(types),
    closed: false,
    walkover: null,
  };
}

type Pair = [number, number];

/**
 * Qualifying schedule for rounds 1 and 2, for any even number of teams.
 *
 * Round 1 pairs neighbours: 1v2, 3v4, 5v6, …
 * Round 2 re-pairs those pairs across each other so nobody meets the same
 * opponent twice. Pairs are taken two at a time; an odd pair left over joins
 * the last two in a three-way rotation.
 */
export function schedulePairings(teamIds: number[], round: 1 | 2): Pair[] {
  const pairs: Pair[] = [];
  for (let i = 0; i + 1 < teamIds.length; i += 2) pairs.push([teamIds[i], teamIds[i + 1]]);
  if (round === 1) return pairs;

  const out: Pair[] = [];
  for (let i = 0; i < pairs.length; ) {
    const left = pairs.length - i;
    if (left === 3) {
      const [p, q, r] = [pairs[i], pairs[i + 1], pairs[i + 2]];
      out.push([p[0], q[0]], [p[1], r[0]], [q[1], r[1]]);
      i += 3;
    } else if (left >= 2) {
      const [p, q] = [pairs[i], pairs[i + 1]];
      out.push([p[0], q[0]], [p[1], q[1]]);
      i += 2;
    } else {
      // A single pair left (only with 2 teams in total): they play again.
      out.push(pairs[i]);
      i += 1;
    }
  }
  return out;
}

/**
 * Group stage schedule: every team meets the other teams of its group once.
 * A group of four plays a full round robin in three rounds (circle method).
 * Returns the pairs of one round, for one group.
 */
export function groupRoundPairings(group: number[], round: number): Pair[] {
  const n = group.length;
  if (n < 2) return [];
  if (n === 4) {
    // 1v2 3v4 · 1v3 2v4 · 1v4 2v3 – the order the players are told.
    const table: Array<Array<[number, number]>> = [
      [[0, 1], [2, 3]],
      [[0, 2], [1, 3]],
      [[0, 3], [1, 2]],
    ];
    return (table[(round - 1) % 3] ?? []).map(([i, j]) => [group[i], group[j]] as Pair);
  }
  // Any other size: circle method, the first team stays and the others rotate.
  const ids = n % 2 === 0 ? [...group] : [...group, -1];
  const m = ids.length;
  const rest = ids.slice(1);
  const k = (round - 1) % (m - 1);
  const line = [ids[0], ...rest.slice(rest.length - k), ...rest.slice(0, rest.length - k)];
  const pairs: Pair[] = [];
  for (let i = 0; i < m / 2; i++) {
    const p: Pair = [line[i], line[m - 1 - i]];
    if (p[0] !== -1 && p[1] !== -1) pairs.push(p[0] < p[1] ? p : [p[1], p[0]]);
  }
  return pairs.sort((x, y) => x[0] - y[0]);
}

/** Team ids in playing order. */
export function teamIds(state: TournamentState): number[] {
  return state.teams.map((t) => t.id).sort((x, y) => x - y);
}

export type GroupId = "A" | "B";
export const GROUP_IDS: readonly GroupId[] = ["A", "B"];

/** Groups format: the first half of the teams is group A, the second half group B. */
export function groupTeams(state: TournamentState, group: GroupId): number[] {
  const ids = teamIds(state);
  const half = Math.ceil(ids.length / 2);
  return group === "A" ? ids.slice(0, half) : ids.slice(half);
}

export function groupOf(state: TournamentState, teamId: number): GroupId | null {
  if (!spec(state).groups) return null;
  return groupTeams(state, "A").includes(teamId) ? "A" : "B";
}

/** Pairings of a qualifying round, court by court. */
export function qualifyingPairings(state: TournamentState, round: RoundNo): Pair[] {
  const s = spec(state);
  if (!s.qualifyingRounds.includes(round)) return [];
  if (s.groups) {
    return [
      ...groupRoundPairings(groupTeams(state, "A"), round),
      ...groupRoundPairings(groupTeams(state, "B"), round),
    ];
  }
  return schedulePairings(teamIds(state), round as 1 | 2);
}

/** One empty duel per round and court. */
export function emptyDuels(teamCount: number, format: FormatId | FormatSpec = "tennessee"): Duel[] {
  const s = typeof format === "string" ? specOf(format) : format;
  const duels: Duel[] = [];
  for (const round of s.rounds) {
    for (let c = 0; c < courtCount(teamCount); c++) duels.push(emptyDuel(round, c, s.matchTypes));
  }
  return duels;
}

export function createInitialState(
  now = Date.now(),
  teamCount: TeamCount = DEFAULT_SETTINGS.teamCount,
  format: FormatId = DEFAULT_SETTINGS.format,
): TournamentState {
  const s = specOf(format);
  const count = s.teamCounts.includes(teamCount) ? teamCount : s.teamCounts[0];
  const settings = structuredClone(DEFAULT_SETTINGS);
  settings.format = format;
  settings.teamCount = count;
  settings.courts = fitCourts(settings.courts, courtCount(count));
  settings.matchMinutes = [...s.defaultMatchMinutes];
  settings.schedule = structuredClone(s.defaultSchedule);
  const state: TournamentState = {
    version: 1,
    rev: 0,
    updatedAt: now,
    settings,
    teams: createTeams(count),
    duels: emptyDuels(count, s),
    roundClosed: [false, false, false, false],
    round3Edited: false,
    manualOrder: {},
    roundClock: freshRoundClock(1),
  };
  return applySchedule(state);
}

export function duelHasStarted(d: Duel): boolean {
  return d.closed || d.matches.some((m) => m.closed || m.score.a > 0 || m.score.b > 0);
}

/**
 * Rebuilds the qualifying (or group) pairings from the list of teams.
 * Duels that already started are left untouched.
 */
export function applySchedule(state: TournamentState): TournamentState {
  const s = spec(state);
  const byRound = new Map(s.qualifyingRounds.map((r) => [r, qualifyingPairings(state, r)]));
  const duels = state.duels.map((d) => {
    if (!byRound.has(d.round) || duelHasStarted(d)) return d;
    const pair = byRound.get(d.round)![d.courtIndex];
    return { ...d, teamA: pair?.[0] ?? null, teamB: pair?.[1] ?? null };
  });
  return { ...state, duels };
}

export function duelsOfRound(state: TournamentState, round: RoundNo): Duel[] {
  return state.duels.filter((d) => d.round === round).sort((x, y) => x.courtIndex - y.courtIndex);
}

export function duelTotals(d: Duel): { a: number; b: number } {
  return d.matches.reduce((acc, m) => ({ a: acc.a + m.score.a, b: acc.b + m.score.b }), { a: 0, b: 0 });
}

/** Index of the running match (first not closed); -1 when all are done. */
export function currentMatchIndex(d: Duel): number {
  return d.matches.findIndex((m) => !m.closed);
}

export type Leader = "a" | "b" | "draw";

export function leader(score: { a: number; b: number }): Leader {
  if (score.a > score.b) return "a";
  if (score.b > score.a) return "b";
  return "draw";
}

export function teamById(state: TournamentState, id: number | null): Team | undefined {
  return id == null ? undefined : state.teams.find((t) => t.id === id);
}

export function courtLabelNumber(state: TournamentState, courtIndex: number): number {
  return state.settings.courts[courtIndex] ?? courtIndex + 2;
}

/** Checks the 2 women + 2 men rule. */
export function lineupValid(team: Team): boolean {
  const f = team.players.filter((p) => p.gender === "F").length;
  const m = team.players.filter((p) => p.gender === "M").length;
  return team.players.length === 4 && f === 2 && m === 2;
}

/**
 * Which players of a team play which match.
 * Women: both women, Men: both men, Mixed 1: man 1 + woman 1, Mixed 2: man 2 + woman 2,
 * Mixed 3: man 1 + woman 2, Mixed 4: man 2 + woman 1.
 * With an incomplete line-up (e.g. injury) the available names are shown; nothing blocks.
 */
export function lineup(team: Team | undefined, type: MatchType | undefined): string[] {
  if (!team) return [];
  const women = team.players.filter((p) => p.gender === "F").map((p) => p.name);
  const men = team.players.filter((p) => p.gender === "M").map((p) => p.name);
  const pair = (m: string | undefined, w: string | undefined) => [m, w].filter((n): n is string => !!n);
  switch (type) {
    case "women":
      return women.slice(0, 2);
    case "men":
      return men.slice(0, 2);
    case "mixed1":
      return pair(men[0], women[0]);
    case "mixed2":
      return pair(men[1], women[1]);
    case "mixed3":
      return pair(men[0], women[1]);
    case "mixed4":
      return pair(men[1], women[0]);
    default:
      return [];
  }
}

export function timerElapsedMs(t: { startedAt: number | null; elapsedMs: number }, now: number): number {
  return t.elapsedMs + (t.startedAt != null ? Math.max(0, now - t.startedAt) : 0);
}

/** Round currently being played: first one of the format not closed (otherwise the last). */
export function activeRound(state: TournamentState): RoundNo {
  const rounds = spec(state).rounds;
  return rounds.find((r) => !state.roundClosed[r - 1]) ?? rounds[rounds.length - 1];
}

export function freshRoundClock(round: RoundNo): RoundClock {
  return { startedAt: null, elapsedMs: 0, minutes: null, round };
}

/** True once the round clock was started (running or paused with time on it). */
export function roundClockTouched(c: RoundClock): boolean {
  return c.startedAt != null || c.elapsedMs > 0;
}

/**
 * Length of the round clock. An untouched clock follows the round on screen
 * (the round's match length from the settings) unless a length was picked by hand.
 */
export function roundClockMinutes(state: TournamentState, viewedRound?: RoundNo): number {
  const c = state.roundClock;
  const round = roundClockTouched(c) || viewedRound == null ? c.round : viewedRound;
  return c.minutes ?? state.settings.matchMinutes[round - 1];
}
