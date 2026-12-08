import type { MySqlTable } from "drizzle-orm/mysql-core";
import * as s from "../src/db/schema";
import { competitorSeed } from "./competitor";
import { departmentSeed } from "./department";
import { judgeSeed } from "./judge";
import { judgeAssignmentSeed } from "./judge-assignment";
import { organizerSeed } from "./organizer";
import { penaltySeed } from "./penalty";
import { presentationSeed } from "./presentation";
import { prizeSeed } from "./prize";
import { roomSeed } from "./room";
import { roundSeed } from "./round";
import { schoolSeed } from "./school";
import { shiftSeed } from "./shift";
import { sponsorSeed } from "./sponsor";
import { sponsorTierSeed } from "./sponsor-tier";
import { teamSeed } from "./team";
import { userAccountSeed } from "./user-account";
import * as gen from "./generated";

export type SeedEntry = { name: string; table: MySqlTable; rows: object[] };

// Each table = hand-written rows (seeds/<table>.ts) + bulk rows (seeds/generated.ts).
// Insert order matters: parents before children (foreign keys).
// To add a table: create seeds/<table>.ts and add it here.
export const seeds: SeedEntry[] = [
  { name: "user_account", table: s.userAccount, rows: [...userAccountSeed, ...gen.genUserAccount] },
  { name: "school", table: s.school, rows: [...schoolSeed, ...gen.genSchool] },
  { name: "team", table: s.team, rows: [...teamSeed, ...gen.genTeam] },
  { name: "competitor", table: s.competitor, rows: [...competitorSeed, ...gen.genCompetitor] },
  { name: "department", table: s.department, rows: [...departmentSeed, ...gen.genDepartment] },
  { name: "organizer", table: s.organizer, rows: [...organizerSeed, ...gen.genOrganizer] },
  { name: "sponsor_tier", table: s.sponsorTier, rows: [...sponsorTierSeed, ...gen.genSponsorTier] },
  { name: "sponsor", table: s.sponsor, rows: [...sponsorSeed, ...gen.genSponsor] },
  { name: "judge", table: s.judge, rows: [...judgeSeed, ...gen.genJudge] },
  { name: "room", table: s.room, rows: [...roomSeed, ...gen.genRoom] },
  { name: "round", table: s.round, rows: roundSeed },
  { name: "shift", table: s.shift, rows: [...shiftSeed, ...gen.genShift] },
  { name: "presentation", table: s.presentation, rows: [...presentationSeed, ...gen.genPresentation] },
  { name: "penalty", table: s.penalty, rows: [...penaltySeed, ...gen.genPenalty] },
  { name: "judge_assignment", table: s.judgeAssignment, rows: [...judgeAssignmentSeed, ...gen.genJudgeAssignment] },
  // After presentations: a placed prize must go to a finalist (trigger in drizzle/0003).
  // The hand-written podium prizes go to the top three teams of the final, by adjusted net score.
  {
    name: "prize",
    table: s.prize,
    rows: [
      ...prizeSeed.map((p) => (p.placement ? { ...p, winningTeamId: gen.podium[p.placement - 1] ?? null } : p)),
      ...gen.genPrize,
    ],
  },
];
