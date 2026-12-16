import { t } from "../i18n/texts";
import { spec } from "./formatSpec";
import { RoundNo, TournamentState } from "./types";

/** Name of a round as players know it: "Round 2", or "Placement round" in the groups format. */
export function roundName(state: TournamentState, round: RoundNo): string {
  const s = spec(state);
  return s.groups && round === s.finalRound ? t.placementRound : t.round(round);
}
