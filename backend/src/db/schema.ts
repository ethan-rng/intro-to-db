import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/mysql-core";

// ---------------------------------------------------------------------------
// Website accounts (supertype) and role subtypes
// ---------------------------------------------------------------------------

export const ACCOUNT_TYPES = ["competitor", "judge", "organizer", "sponsor"] as const;

// Every person who logs into the competition website has one row here.
// account_type says which single role the account has; the matching row lives in that
// subtype table. Triggers in drizzle/0004 stop a role row on an account of another type,
// so an account can never hold two roles.
export const userAccount = mysqlTable(
  "user_account",
  {
    accountId: int("account_id").autoincrement().primaryKey(),
    username: varchar("username", { length: 50 }).notNull().unique(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    firstName: varchar("first_name", { length: 100 }).notNull(),
    lastName: varchar("last_name", { length: 100 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    lastLogin: timestamp("last_login"),
    accountType: mysqlEnum("account_type", ACCOUNT_TYPES).notNull(),
  },
  (t) => [
    check("email_format", sql`${t.email} LIKE '%_@_%._%'`),
    check(
      "login_after_creation",
      sql`${t.lastLogin} IS NULL OR ${t.lastLogin} >= ${t.createdAt}`,
    ),
  ],
);

export const school = mysqlTable("school", {
  schoolId: int("school_id").autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  city: varchar("city", { length: 100 }),
});

// A team keeps at least one competitor: enforced by the team_keeps_competitor triggers (drizzle/0003).
export const team = mysqlTable("team", {
  teamId: int("team_id").autoincrement().primaryKey(),
  teamName: varchar("team_name", { length: 100 }).notNull().unique(),
});

export const competitor = mysqlTable(
  "competitor",
  {
    accountId: int("account_id")
      .primaryKey()
      .references(() => userAccount.accountId, { onDelete: "cascade" }),
    schoolId: int("school_id")
      .notNull()
      .references(() => school.schoolId),
    teamId: int("team_id")
      .notNull()
      .references(() => team.teamId),
    program: varchar("program", { length: 100 }),
    yearOfStudy: int("year_of_study"),
  },
  (t) => [check("year_of_study_range", sql`${t.yearOfStudy} BETWEEN 1 AND 6`)],
);

export const department = mysqlTable("department", {
  departmentId: int("department_id").autoincrement().primaryKey(),
  departmentName: varchar("department_name", { length: 100 })
    .notNull()
    .unique(),
  description: text("description"),
});

export const organizer = mysqlTable("organizer", {
  accountId: int("account_id")
    .primaryKey()
    .references(() => userAccount.accountId, { onDelete: "cascade" }),
  departmentId: int("department_id")
    .notNull()
    .references(() => department.departmentId),
  position: varchar("position", { length: 100 }),
});

// ---------------------------------------------------------------------------
// Sponsors and prizes
// ---------------------------------------------------------------------------

export const sponsorTier = mysqlTable(
  "sponsor_tier",
  {
    tierId: int("tier_id").autoincrement().primaryKey(),
    tierName: varchar("tier_name", { length: 50 }).notNull().unique(),
    minAmount: decimal("min_amount", { precision: 10, scale: 2 }).notNull(),
    boothIncluded: boolean("booth_included").notNull().default(false),
    judgeSeats: int("judge_seats").notNull().default(0),
  },
  (t) => [
    check("tier_min_nonnegative", sql`${t.minAmount} >= 0`),
    check("tier_seats_nonnegative", sql`${t.judgeSeats} >= 0`),
  ],
);

// A sponsor is a user account (role subtype): the company's contact person logs in,
// and user_account holds their name, email and phone.
// amount must meet the tier minimum: enforced by the sponsor_amount_meets_tier triggers (drizzle/0003).
export const sponsor = mysqlTable(
  "sponsor",
  {
    accountId: int("account_id")
      .primaryKey()
      .references(() => userAccount.accountId, { onDelete: "cascade" }),
    tierId: int("tier_id")
      .notNull()
      .references(() => sponsorTier.tierId),
    companyName: varchar("company_name", { length: 200 }).notNull(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    signedDate: date("signed_date", { mode: "string" }),
  },
  (t) => [check("sponsor_amount_positive", sql`${t.amount} > 0`)],
);

// A judge is a user account who may work for a sponsor, or be independent (sponsor_id is null).
export const judge = mysqlTable("judge", {
  accountId: int("account_id")
    .primaryKey()
    .references(() => userAccount.accountId, { onDelete: "cascade" }),
  sponsorId: int("sponsor_id").references(() => sponsor.accountId, {
    onDelete: "set null",
  }),
  jobTitle: varchar("job_title", { length: 100 }),
});

// winning_team_id stays null until the prize is awarded. Only the first-, second- and
// third-place prizes carry a placement, one prize each; the rest have none.
// A placed prize can only go to a finalist: enforced by the prize_placed_to_finalist triggers (drizzle/0003).
export const prize = mysqlTable(
  "prize",
  {
    prizeId: int("prize_id").autoincrement().primaryKey(),
    sponsorId: int("sponsor_id")
      .notNull()
      .references(() => sponsor.accountId),
    winningTeamId: int("winning_team_id").references(() => team.teamId, {
      onDelete: "set null",
    }),
    prizeName: varchar("prize_name", { length: 100 }).notNull(),
    placement: int("placement"),
    cashValue: decimal("cash_value", { precision: 10, scale: 2 }),
  },
  (t) => [
    unique("prize_placement_once").on(t.placement),
    check("prize_placement_podium", sql`${t.placement} IN (1, 2, 3)`),
    check("prize_cash_nonnegative", sql`${t.cashValue} >= 0`),
  ],
);

// ---------------------------------------------------------------------------
// Event logistics
// ---------------------------------------------------------------------------

export const room = mysqlTable(
  "room",
  {
    roomId: int("room_id").autoincrement().primaryKey(),
    building: varchar("building", { length: 100 }).notNull(),
    roomNumber: varchar("room_number", { length: 20 }).notNull(),
    capacity: int("capacity"),
  },
  (t) => [
    unique("room_building_number").on(t.building, t.roomNumber),
    check("room_capacity_positive", sql`${t.capacity} > 0`),
  ],
);

export const round = mysqlTable(
  "round",
  {
    roundId: int("round_id").autoincrement().primaryKey(),
    roundName: varchar("round_name", { length: 50 }).notNull(),
    roundNumber: int("round_number").notNull().unique(),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
  },
  (t) => [
    check("round_time_order", sql`${t.endTime} > ${t.startTime}`),
    check("round_number_positive", sql`${t.roundNumber} >= 1`),
  ],
);

export const shift = mysqlTable(
  "shift",
  {
    shiftId: int("shift_id").autoincrement().primaryKey(),
    organizerId: int("organizer_id")
      .notNull()
      .references(() => organizer.accountId, { onDelete: "cascade" }),
    roomId: int("room_id")
      .notNull()
      .references(() => room.roomId),
    shiftRole: varchar("shift_role", { length: 50 }),
    startTime: timestamp("start_time").notNull(),
    endTime: timestamp("end_time").notNull(),
  },
  (t) => [check("shift_time_order", sql`${t.endTime} > ${t.startTime}`)],
);

// ---------------------------------------------------------------------------
// Presentations and judging
// ---------------------------------------------------------------------------

// Junction of team, round and room. A team presents at most once per round.
// A round keeps at least one presentation: enforced by the round_keeps_presentation triggers (drizzle/0003).
export const presentation = mysqlTable(
  "presentation",
  {
    presentationId: int("presentation_id").autoincrement().primaryKey(),
    teamId: int("team_id")
      .notNull()
      .references(() => team.teamId, { onDelete: "cascade" }),
    roundId: int("round_id")
      .notNull()
      .references(() => round.roundId),
    roomId: int("room_id")
      .notNull()
      .references(() => room.roomId),
  },
  (t) => [unique("team_once_per_round").on(t.teamId, t.roundId)],
);

export const penalty = mysqlTable(
  "penalty",
  {
    penaltyId: int("penalty_id").autoincrement().primaryKey(),
    presentationId: int("presentation_id")
      .notNull()
      .references(() => presentation.presentationId, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    pointsDeducted: int("points_deducted").notNull(),
  },
  (t) => [check("penalty_positive", sql`${t.pointsDeducted} > 0`)],
);

// score, comment and submitted_at stay null until the judge submits; a submitted score has a time.
export const judgeAssignment = mysqlTable(
  "judge_assignment",
  {
    assignmentId: int("assignment_id").autoincrement().primaryKey(),
    judgeId: int("judge_id")
      .notNull()
      .references(() => judge.accountId, { onDelete: "cascade" }),
    presentationId: int("presentation_id")
      .notNull()
      .references(() => presentation.presentationId, { onDelete: "cascade" }),
    score: int("score"),
    comment: text("comment"),
    submittedAt: timestamp("submitted_at"),
  },
  (t) => [
    unique("judge_once_per_presentation").on(t.judgeId, t.presentationId),
    check("score_range", sql`${t.score} between 0 and 100`),
    check(
      "submission_complete",
      sql`(${t.score} IS NULL AND ${t.submittedAt} IS NULL AND ${t.comment} IS NULL) OR (${t.score} IS NOT NULL AND ${t.submittedAt} IS NOT NULL)`,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Relations (for Drizzle's relational query API)
// ---------------------------------------------------------------------------

export const userAccountRelations = relations(userAccount, ({ one }) => ({
  competitor: one(competitor),
  judge: one(judge),
  organizer: one(organizer),
  sponsor: one(sponsor),
}));

export const schoolRelations = relations(school, ({ many }) => ({
  competitors: many(competitor),
}));

export const teamRelations = relations(team, ({ many }) => ({
  competitors: many(competitor),
  presentations: many(presentation),
  prizesWon: many(prize),
}));

export const competitorRelations = relations(competitor, ({ one }) => ({
  account: one(userAccount, {
    fields: [competitor.accountId],
    references: [userAccount.accountId],
  }),
  school: one(school, {
    fields: [competitor.schoolId],
    references: [school.schoolId],
  }),
  team: one(team, { fields: [competitor.teamId], references: [team.teamId] }),
}));

export const departmentRelations = relations(department, ({ many }) => ({
  organizers: many(organizer),
}));

export const organizerRelations = relations(organizer, ({ one, many }) => ({
  account: one(userAccount, {
    fields: [organizer.accountId],
    references: [userAccount.accountId],
  }),
  department: one(department, {
    fields: [organizer.departmentId],
    references: [department.departmentId],
  }),
  shifts: many(shift),
}));

export const sponsorTierRelations = relations(sponsorTier, ({ many }) => ({
  sponsors: many(sponsor),
}));

export const sponsorRelations = relations(sponsor, ({ one, many }) => ({
  account: one(userAccount, {
    fields: [sponsor.accountId],
    references: [userAccount.accountId],
  }),
  tier: one(sponsorTier, {
    fields: [sponsor.tierId],
    references: [sponsorTier.tierId],
  }),
  judges: many(judge),
  prizes: many(prize),
}));

export const judgeRelations = relations(judge, ({ one, many }) => ({
  account: one(userAccount, {
    fields: [judge.accountId],
    references: [userAccount.accountId],
  }),
  sponsor: one(sponsor, {
    fields: [judge.sponsorId],
    references: [sponsor.accountId],
  }),
  assignments: many(judgeAssignment),
}));

export const prizeRelations = relations(prize, ({ one }) => ({
  sponsor: one(sponsor, {
    fields: [prize.sponsorId],
    references: [sponsor.accountId],
  }),
  winningTeam: one(team, {
    fields: [prize.winningTeamId],
    references: [team.teamId],
  }),
}));

export const roomRelations = relations(room, ({ many }) => ({
  shifts: many(shift),
  presentations: many(presentation),
}));

export const roundRelations = relations(round, ({ many }) => ({
  presentations: many(presentation),
}));

export const shiftRelations = relations(shift, ({ one }) => ({
  organizer: one(organizer, {
    fields: [shift.organizerId],
    references: [organizer.accountId],
  }),
  room: one(room, { fields: [shift.roomId], references: [room.roomId] }),
}));

export const presentationRelations = relations(
  presentation,
  ({ one, many }) => ({
    team: one(team, {
      fields: [presentation.teamId],
      references: [team.teamId],
    }),
    round: one(round, {
      fields: [presentation.roundId],
      references: [round.roundId],
    }),
    room: one(room, {
      fields: [presentation.roomId],
      references: [room.roomId],
    }),
    penalties: many(penalty),
    judgeAssignments: many(judgeAssignment),
  }),
);

export const penaltyRelations = relations(penalty, ({ one }) => ({
  presentation: one(presentation, {
    fields: [penalty.presentationId],
    references: [presentation.presentationId],
  }),
}));

export const judgeAssignmentRelations = relations(
  judgeAssignment,
  ({ one }) => ({
    judge: one(judge, {
      fields: [judgeAssignment.judgeId],
      references: [judge.accountId],
    }),
    presentation: one(presentation, {
      fields: [judgeAssignment.presentationId],
      references: [presentation.presentationId],
    }),
  }),
);
