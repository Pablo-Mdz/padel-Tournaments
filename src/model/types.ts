// Tournament data model. Everything that is persisted lives in `TournamentState`.

export type Gender = "F" | "M";
export type RoundNo = 1 | 2 | 3 | 4;
export type Side = "a" | "b";

/**
 * Every kind of match a duel can hold. Which ones a duel plays, and in which order,
 * is set by the format (see `formatSpec.ts`).
 * mixed1 = man 1 + woman 1, mixed2 = man 2 + woman 2,
 * mixed3 = man 1 + woman 2, mixed4 = man 2 + woman 1.
 */
export const MATCH_TYPES = ["women", "men", "mixed1", "mixed2", "mixed3", "mixed4"] as const;
export type MatchType = (typeof MATCH_TYPES)[number];

/** Every round any format can have. A format plays a prefix of this list. */
export const ROUNDS: readonly RoundNo[] = [1, 2, 3, 4];

/**
 * How the tournament is played.
 * - tennessee: 3 rounds, 4 matches per duel, the champion has the most points.
 * - groups: 2 groups of 4, 3 group rounds, then a placement round (1st v 1st …), 6 matches per duel.
 */
export const FORMAT_IDS = ["tennessee", "groups"] as const;
export type FormatId = (typeof FORMAT_IDS)[number];

/** Team counts the schedule supports. Each duel needs a court, so courts = teams / 2. */
export const TEAM_COUNTS = [4, 6, 8, 10] as const;
export type TeamCount = (typeof TEAM_COUNTS)[number];

export interface Player {
  id: string;
  name: string;
  gender: Gender;
}

export interface Team {
  /** Fixed team number, counting from 1. Names may change, the id never does. */
  id: number;
  name: string;
  players: Player[];
}

export interface Match {
  type: MatchType;
  score: { a: number; b: number };
  closed: boolean;
}

export interface Duel {
  id: string;
  round: RoundNo;
  /** Index into `settings.courts` – never the displayed number. */
  courtIndex: number;
  teamA: number | null;
  teamB: number | null;
  matches: Match[];
  closed: boolean;
  /** Side that did not show up; the result is then entered by hand. */
  walkover: Side | null;
}

export interface ScheduleItem {
  from: string;
  to: string;
  label: string;
}

export interface Settings {
  /** Tournament format; decides rounds, matches per duel and how the winner is found. */
  format: FormatId;
  title: string;
  subtitle: string;
  date: string;
  /** How many teams play. One duel per two teams, so this also sets the number of courts. */
  teamCount: TeamCount;
  /** Real court numbers of the club, one per court in play. */
  courts: number[];
  /** Club or event logo as a data URL; null falls back to the app's own mark. */
  logo: string | null;
  /** Match length in minutes per round (index 0 = round 1). Always 4 entries; a format uses its own rounds. */
  matchMinutes: [number, number, number, number];
  schedule: ScheduleItem[];
}

/** Contexts in which the organiser breaks ties by hand. */
export type RankingContext = "qualifying" | "overall" | "groupA" | "groupB";

export interface TournamentState {
  version: 1;
  /** Incremented on every change (sync between tabs). */
  rev: number;
  updatedAt: number;
  settings: Settings;
  teams: Team[];
  duels: Duel[];
  /** One flag per round (always 4); a format only uses its own rounds. */
  roundClosed: [boolean, boolean, boolean, boolean];
  /** true once the final round's pairings (round 3, or the placement round) were edited by hand. */
  round3Edited: boolean;
  /** Manual order (team ids), used as the last tie-breaker. */
  manualOrder: Partial<Record<RankingContext, number[]>>;
  /** Countdown for the round on all courts – run by the organiser, shown to everyone. */
  roundClock: RoundClock;
}

export interface RoundClock {
  startedAt: number | null;
  elapsedMs: number;
  /** Chosen length; null = the round's default from the settings. */
  minutes: number | null;
  /** Round the clock is running (or last ran) for. */
  round: RoundNo;
}
