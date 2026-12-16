import { FormatId, MatchType, RoundNo, ScheduleItem, TeamCount, TournamentState } from "./types";

/** The structural rules of a format: what the schedule, scoring and standings code needs. */
export interface FormatSpec {
  id: FormatId;
  /** Rounds played, in order. */
  rounds: RoundNo[];
  /** Round whose pairings come from the table of the rounds before it. */
  finalRound: RoundNo;
  /** Rounds that make up the qualifying (or group) table. */
  qualifyingRounds: RoundNo[];
  /** Matches of every duel, in playing order. */
  matchTypes: MatchType[];
  /** true: two groups, a placement round decides the final ranking. */
  groups: boolean;
  /** Team counts this format can be played with. */
  teamCounts: TeamCount[];
  /** Defaults applied when the format is chosen. */
  defaultMatchMinutes: [number, number, number, number];
  defaultSchedule: ScheduleItem[];
}

export const TENNESSEE_SPEC: FormatSpec = {
  id: "tennessee",
  rounds: [1, 2, 3],
  finalRound: 3,
  qualifyingRounds: [1, 2],
  matchTypes: ["women", "men", "mixed1", "mixed2"],
  groups: false,
  teamCounts: [4, 6, 8, 10],
  defaultMatchMinutes: [15, 15, 20, 15],
  defaultSchedule: [
    { from: "11:45", to: "12:00", label: "Check-in" },
    { from: "12:00", to: "13:00", label: "Round 1" },
    { from: "13:00", to: "13:15", label: "Break" },
    { from: "13:15", to: "14:15", label: "Round 2" },
    { from: "14:15", to: "14:30", label: "Break & standings" },
    { from: "14:30", to: "15:50", label: "Round 3" },
    { from: "15:50", to: "16:00", label: "Award ceremony" },
  ],
};

/**
 * Two groups of four. Every team meets the other three of its group, then
 * 1st plays 1st, 2nd plays 2nd … for places 1–8. Every man plays with every
 * woman of his team once, so no team can pick its strongest mixed pairs.
 * Order: mixed pairs alternate so nobody plays three matches in a row.
 */
export const GROUPS_SPEC: FormatSpec = {
  id: "groups",
  rounds: [1, 2, 3, 4],
  finalRound: 4,
  qualifyingRounds: [1, 2, 3],
  matchTypes: ["women", "men", "mixed1", "mixed2", "mixed3", "mixed4"],
  groups: true,
  teamCounts: [8],
  defaultMatchMinutes: [10, 10, 10, 15],
  defaultSchedule: [
    { from: "12:00", to: "13:00", label: "Group round 1" },
    { from: "13:00", to: "14:00", label: "Group round 2" },
    { from: "14:00", to: "15:00", label: "Group round 3" },
    { from: "15:00", to: "15:10", label: "Break & group tables" },
    { from: "15:10", to: "16:40", label: "Placement round" },
    { from: "16:40", to: "17:00", label: "Award ceremony" },
  ],
};

export const FORMAT_SPECS: Record<FormatId, FormatSpec> = {
  tennessee: TENNESSEE_SPEC,
  groups: GROUPS_SPEC,
};

export const specOf = (format: FormatId | undefined): FormatSpec => FORMAT_SPECS[format ?? "tennessee"] ?? TENNESSEE_SPEC;

export const spec = (state: TournamentState): FormatSpec => specOf(state.settings.format);

export const isFinalRound = (state: TournamentState, round: RoundNo): boolean => spec(state).finalRound === round;

/** Last round of the format. */
export const lastRound = (state: TournamentState): RoundNo => {
  const r = spec(state).rounds;
  return r[r.length - 1];
};
