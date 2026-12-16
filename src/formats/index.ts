import type { TournamentState } from "../model/types";
import { groups } from "./groups";
import { tennessee } from "./tennessee";
import type { TournamentFormat } from "./types";

/** Every tournament format the app knows, picked in Setup. */
export const FORMATS: TournamentFormat[] = [tennessee, groups];

/** The format this tournament is played in. */
export const currentFormat = (state?: TournamentState): TournamentFormat =>
  FORMATS.find((f) => f.id === state?.settings.format) ?? FORMATS[0];

export type { RuleSection, TournamentFormat } from "./types";
