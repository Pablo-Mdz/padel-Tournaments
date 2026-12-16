import { t } from "../i18n/texts";
import { GROUPS_SPEC } from "../model/formatSpec";
import { courtCount, groupTeams } from "../model/tournament";
import type { TournamentState } from "../model/types";
import type { RuleSection, TournamentFormat } from "./types";

/**
 * Groups + placement: two groups of four, every duel played as six matches so
 * every man plays with every woman of his team, then a placement round in which
 * 1st meets 1st, 2nd meets 2nd, and so on.
 */
export const groups: TournamentFormat = {
  id: GROUPS_SPEC.id,
  name: "Tennessee – Groups & Placement",
  tagline: "Two groups. Six matches per duel. Then play for your place.",

  rules(state: TournamentState): RuleSection[] {
    const [g1, g2, g3, place] = state.settings.matchMinutes;
    const sameGroupLength = g1 === g2 && g2 === g3;
    const courts = courtCount(state.teams.length);
    const names = (ids: number[]) =>
      ids.map((id) => state.teams.find((tm) => tm.id === id)?.name ?? `${t.team} ${id}`).join(", ");

    return [
      {
        id: "team",
        poster: true,
        title: "Your team",
        lead: `Four players: two women and two men. ${state.teams.length} teams in two groups, on ${courts} courts.`,
        points: [
          `${t.group("A")}: ${names(groupTeams(state, "A"))}.`,
          `${t.group("B")}: ${names(groupTeams(state, "B"))}.`,
          "The same four players stay together all day.",
        ],
      },
      {
        id: "duel",
        poster: true,
        title: "One duel = six matches",
        lead: "Your team faces another team and plays six matches back to back on the same court:",
        points: [
          "1 · Women — the two women against the two women.",
          "2 · Men — the two men against the two men.",
          "3 · Mixed 1 — man 1 and woman 1.",
          "4 · Mixed 2 — man 2 and woman 2.",
          "5 · Mixed 3 — man 1 and woman 2.",
          "6 · Mixed 4 — man 2 and woman 1.",
          "Every man plays once with each woman of his team, so nobody can pick the strongest mixed pairs.",
        ],
      },
      {
        id: "points",
        poster: true,
        title: "The points — not normal padel scoring",
        lead: sameGroupLength
          ? `Each match lasts ${g1} minutes in the groups and ${place} minutes in the placement round.`
          : `Group rounds: ${g1}, ${g2} and ${g3} minutes per match. Placement round: ${place} minutes per match.`,
        points: [
          "+1 when the opponents make a mistake.",
          "+2 when you win the point outright and the opponents never touch the ball.",
          "One serve per point only — there is no second serve.",
          "The serve rotates through all four players, the way it does in a tie-break.",
          "The points of all six matches add up to the team score of the duel.",
        ],
      },
      {
        id: "groups",
        poster: true,
        title: "The group stage",
        lead: "Three rounds: you meet every other team of your group once.",
        points: [
          "Round 1: 1st v 2nd and 3rd v 4th team of each group. Round 2: 1v3, 2v4. Round 3: 1v4, 2v3.",
          "The group table counts points, not duels won: every single point helps.",
          "Level on points? The difference decides, then the duel between the tied teams.",
        ],
      },
      {
        id: "placement",
        poster: true,
        title: "The placement round",
        lead: "After the groups, every team plays once more – against the team in the same place of the other group.",
        points: [
          `1st A v 1st B for the title, on ${t.court(state.settings.courts[0] ?? 1)}.`,
          "2nd v 2nd for 3rd place, 3rd v 3rd for 5th place, 4th v 4th for 7th place.",
          "The team with more points in that duel takes the better place. A draw goes to the team with more points in the groups.",
        ],
      },
      {
        id: "reporting",
        poster: true,
        title: "After each match",
        lead: 'Come by reception and tell us the result, for example "10 to 15".',
        points: ["It is on the screen within seconds.", "Got it wrong? Tell us — it can be corrected at any time."],
      },
      {
        id: "table",
        title: "Reading the tables",
        lead: "The TV rotates between the live scores, the final ranking and the two group tables.",
        points: [
          "PF — the points you scored. In the groups this is the column that counts.",
          "PA — the points your opponents scored.",
          "+/− — the difference between the two.",
          "P W D L — duels played, won, drawn and lost. They do not decide anything.",
        ],
      },
    ];
  },
};
