/**
 * Bulk seed data, generated deterministically (seeded PRNG) so every run
 * produces exactly the same rows. These rows are appended after the
 * hand-written rows in seeds/<table>.ts; IDs continue where those end.
 *
 * Tune the sizes in COUNTS to grow or shrink the dataset.
 */
import type * as s from "../src/db/schema";
import { departmentSeed } from "./department";
import { judgeSeed } from "./judge";
import { judgeAssignmentSeed } from "./judge-assignment";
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

const COUNTS = {
  schools: 30, // totals, including hand-written rows
  teams: 300,
  departments: 8,
  organizers: 60, // generated organizers
  sponsors: 60, // total, including hand-written rows
  judges: 150, // generated judges
  prizes: 60,
  rooms: 40,
  shifts: 500,
  finalists: 40, // teams presenting in round 2
  judgesPerPrelim: 4,
  judgesPerFinal: 5,
};

// ---------------------------------------------------------------------------
// Deterministic random helpers
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260314);
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;
const chance = (p: number) => rand() < p;
const shuffle = <T>(xs: T[]): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};
const money = (n: number) => n.toFixed(2);
const nextId = <T>(rows: T[], key: keyof T) => Math.max(0, ...rows.map((r) => Number(r[key]))) + 1;
const utc = (day: string, minutes: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + minutes * 60_000);
const EVENT_DAY = "2026-03-14";

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

const FIRST = [
  "Aaliyah", "Adam", "Aiden", "Alex", "Amara", "Amir", "Ana", "Andre", "Arjun", "Ava", "Ben", "Bianca",
  "Caleb", "Camila", "Chloe", "Daniel", "Diego", "Dina", "Eli", "Emma", "Ethan", "Fatima", "Felix",
  "Gabriel", "Grace", "Hassan", "Ines", "Isaac", "Isla", "Jae", "Jasmine", "Javier", "Kai", "Kara",
  "Leah", "Leo", "Lucas", "Maya", "Mei", "Mia", "Mohammed", "Nathan", "Nia", "Noah", "Olivia", "Omar",
  "Owen", "Quinn", "Rahul", "Riley", "Rohan", "Sam", "Sara", "Sebastian", "Simone", "Tariq", "Tessa",
  "Uma", "Victor", "Wei", "Yara", "Yusuf", "Zara", "Zoe",
];
const LAST = [
  "Ali", "Anderson", "Baker", "Bose", "Campbell", "Castro", "Choi", "Clarke", "Cohen", "Das", "Diaz",
  "Dubois", "Evans", "Ferreira", "Fraser", "Gill", "Gomez", "Gupta", "Hall", "Han", "Hughes", "Ibrahim",
  "Ito", "Jensen", "Johnson", "Kaur", "Khan", "Kowalski", "Lam", "Lee", "Li", "MacDonald", "Martin",
  "Mehta", "Murphy", "Nakamura", "Novak", "Obi", "Park", "Rossi", "Roy", "Santos", "Schmidt", "Shah",
  "Silva", "Smith", "Tan", "Taylor", "Thompson", "Tremblay", "Wang", "Williams", "Wong", "Wu", "Yilmaz",
  "Young", "Zhang",
];
const SCHOOLS: [string, string][] = [
  ["Toronto Metropolitan University", "Toronto"],
  ["York University", "Toronto"],
  ["Queen's University", "Kingston"],
  ["Western University", "London"],
  ["University of Ottawa", "Ottawa"],
  ["Carleton University", "Ottawa"],
  ["Wilfrid Laurier University", "Waterloo"],
  ["Concordia University", "Montreal"],
  ["McGill University", "Montreal"],
  ["HEC Montréal", "Montreal"],
  ["University of British Columbia", "Vancouver"],
  ["Simon Fraser University", "Burnaby"],
  ["University of Alberta", "Edmonton"],
  ["University of Calgary", "Calgary"],
  ["Dalhousie University", "Halifax"],
  ["Copenhagen Business School", "Copenhagen"],
  ["National University of Singapore", "Singapore"],
  ["University of Auckland", "Auckland"],
  ["Maastricht University", "Maastricht"],
  ["Chulalongkorn University", "Bangkok"],
  ["University of Hong Kong", "Hong Kong"],
  ["Bocconi University", "Milan"],
  ["University of Sydney", "Sydney"],
  ["BI Norwegian Business School", "Oslo"],
  ["Indian Institute of Management Ahmedabad", "Ahmedabad"],
  ["University of Cape Town", "Cape Town"],
  ["ESADE Business School", "Barcelona"],
];
const PROGRAMS = [
  "Commerce", "Finance", "Accounting", "Economics", "Business Administration (HBA)",
  "Marketing", "Management", "Actuarial Science", "Statistics", "Mathematics",
  "Supply Chain Management", "Entrepreneurship", "Political Science", "Engineering",
];
/** Team names: these puns are used first, then adjective + noun combinations. */
const PUNS = [
  "Return on Investment Bankers", "Hedge Fund Hedgehogs", "The Big Short Kings", "Wolves of Bay Street",
  "Goldman Snacks", "Morgan Stanley Cup", "The Synergy Squad", "Pivot Table Pushers",
  "Excel-erators", "Spreadsheet Savants", "EBITDA Explorers", "The Balance Sheet Bandits",
  "Cash Cows", "Debt Collectors", "Capital Gains Gang", "Dividend Divas",
  "Bear-ly Profitable", "Bull in a China Shop", "Accrual Intentions", "Net Present Valuers",
  "The Discounted Cash Flows", "Margin Calls", "The Circuit Breakers", "Blue Ocean Strategists",
  "The Low-Hanging Fruit", "Move the Needle", "Circle Back Crew", "Synergy & Chill",
  "Bottom Line Busters", "The Due Diligents", "Quarterly Earnings Call", "Lean Six Sigmas",
  "Porter's Five Forces", "SWOT Team", "The Value Proposition", "Boston Consulting Groupies",
  "Big Four-tune Tellers", "Hostile Take-Overachievers", "Golden Parachuters", "IPO-tatoes",
  "Compound Interest Club", "Bonds, James Bonds", "Mutual Fund Fun Club", "Stonks Only Go Up",
  "Buy Low Sell High", "Diversify or Die", "Elevator Pitch Perfect", "Slide Deck Wizards",
  "KPI Kings", "OKR Overachievers", "CAGR Free", "Rule of 72",
  "The Arbitrageurs", "Market Makers", "Shark Tank Survivors", "Unicorn Hunters",
  "Burn Rate Bandits", "Series A Team", "Pre-Revenue Legends", "The Runway Extenders",
  "Chief Synergy Officers", "Assets & Liabilities", "Debits & Credits", "The Amortizers",
  "Per My Last Email", "Let's Take This Offline", "Paradigm Shifters", "Thought Leaders",
  "Ballpark Figures", "Back of the Napkin", "Hockey Stick Growth", "Profit & Glow",
  "Loan Rangers", "Fund Managers of Fun", "The Overtime Billers", "Billable Hours",
  "Scope Creepers", "Deliverable Dealers",
];
const ADJ = [
  "Bullish", "Bearish", "Leveraged", "Liquid", "Diversified", "Hedged", "Compounding", "Accrued",
  "Audited", "Amortized", "Capitalized", "Vested", "Tax-Free", "Offshore", "Overvalued", "Undervalued",
  "Blue-Chip", "Synergistic", "Disruptive", "Agile", "Scalable", "Lean", "Strategic", "Profitable",
  "Solvent", "Bankable", "Premium", "Golden", "Venture", "Angel", "Quarterly", "Fiscal",
  "Bottom-Line", "Big-Picture", "Recession-Proof", "Volatile", "Arbitrage", "Billable", "Fiduciary", "Inflation-Adjusted",
];
const NOUN = [
  "Bulls", "Bears", "Brokers", "Bankers", "Consultants", "Analysts", "Auditors", "Actuaries",
  "Accountants", "Underwriters", "Raiders", "Rainmakers", "Wolves", "Sharks", "Unicorns", "Titans",
  "Tycoons", "Moguls", "Magnates", "Capitalists", "Hedgehogs", "Stakeholders", "Shareholders", "Partners",
  "Associates", "Interns", "Execs", "Founders", "Disruptors", "Synergizers", "Spreadsheets", "Pivot Tables",
  "Portfolios", "Dividends", "Assets", "Margins", "Ventures", "Holdings", "Ledgers", "Mergers",
];
const DEPARTMENTS: [string, string][] = [
  ["Marketing", "Outreach, social media and promotional material."],
  ["Delegate Experience", "Delegate check-in, hotels, socials and team support."],
  ["Finance", "Budgeting, reimbursements and sponsor invoicing."],
  ["Case Writing", "Writing, vetting and distributing the case packages."],
  ["Food & Hospitality", "Catering, dietary needs and volunteer meals."],
  ["Design", "Branding, signage and delegate swag."],
];
const POSITIONS = ["Coordinator", "Volunteer", "Lead", "Associate", "Director", "Assistant"];
const TIERS: { tierName: string; minAmount: number; boothIncluded: boolean; judgeSeats: number }[] = [
  { tierName: "Platinum", minAmount: 25000, boothIncluded: true, judgeSeats: 4 },
  { tierName: "Community", minAmount: 250, boothIncluded: false, judgeSeats: 0 },
];
/** Sponsor names: these puns are used first, then bank-style combinations. */
const SPONSOR_PUNS = [
  "Royal Bank of Canadia", "Toronto-Dominion of Fun", "Scotia-ish Bank",
  "Maple Leaf Ledger Co.", "Moose Jaw Mutual", "Bay Street Bagels & Bonds",
  "Deloitte & Delight", "Ernst & Young Money", "KPMGee Whiz",
  "BlackRock Paper Scissors", "Morgan Stanley Cupcakes", "J.P. Morgain Chase",
  "Vanguard of the Galaxy", "Berkshire Hatha-yay", "Lehman Sisters",
  "Accent-ure Consulting", "Boston Consulting Grove", "Bain & Gain Capital",
  "Fidelity & Fries", "Wealthsimple-ish", "Sun Life's a Beach",
  "Manulife Is Good", "CIBC (Canadians In Business Casual)", "Desjardins de Jardin",
  "Bank of the Loonie Bin", "Interest Rate Ice Cream Co.", "Compound Interest Coffee",
  "Liquidity Lemonade Stand", "Stocks & Socks Inc.", "The Hedge Fund (Gardening Services)",
];
const CO_A = [
  "Loonie", "Toonie", "Maple", "Beaver", "Moose", "Northern", "Royal", "Dominion",
  "Laurentian", "Muskoka", "Rideau", "Prairie", "Granite", "Harbour", "Lakeshore", "Summit",
  "Keystone", "Bluenose", "Polar", "Caribou", "Timber", "Aurora", "Union", "Sterling",
];
const CO_B = [
  "Bank", "Capital", "Trust", "Financial", "Securities", "Wealth",
  "Partners", "Advisory", "Holdings", "Consulting", "Credit Union", "Investments",
  "Asset Management", "Insurance", "Mutual", "& Co.", "Group", "Equity",
];
const JOB_TITLES = [
  "Managing Director", "Partner", "Senior Consultant", "Engagement Manager", "Investment Banking Associate",
  "VP, Equity Research", "Portfolio Manager", "Chief Financial Officer", "Strategy Director", "Principal",
  "Head of M&A", "Chief Synergy Officer", "Professor of Finance", "Associate Professor of Strategy", "Founder & CEO",
];
const PRIZE_NAMES = [
  "Best Financial Model", "Best Market Entry Strategy", "Best Valuation", "Best Deck Design",
  "Best Q&A Defense", "Best ESG Strategy", "Best Turnaround Plan", "Best Risk Assessment",
  "Best Implementation Roadmap", "Best Executive Summary", "Best Excel Wizardry", "Most Bullish Pitch",
  "Best Use of a Pie Chart", "Most Synergistic Synergies", "Best Pivot", "Best First-Year Team",
  "Best Dressed (Business Formal)", "People's Choice",
];
const BUILDINGS = ["Ivey Business School", "Social Science Centre", "Middlesex College", "Weldon Library", "University College", "Natural Sciences Centre"];
const SHIFT_ROLES = ["Room Monitor", "Timekeeper", "Sponsor Host", "Check-in Desk", "AV Support", "Runner", "Photographer", "Case Distribution", "Judge Liaison"];
const COMMENTS = [
  "Clear problem framing.", "Recommendations were a bit rushed.", "Excellent financial model.",
  "Good idea, weak validation.", "Ran over time.", "Very polished deck.",
  "Impressive analytical depth.", "Needs a clearer business case.", "Great teamwork on stage.",
  "Strong use of the case exhibits.", "Slides were hard to read.", "Creative approach to a common problem.",
  "Would like to see more sensitivity analysis.", "Implementation timeline was realistic.", "Answered questions confidently.",
  "NPV assumptions felt optimistic.", "The synergies were very synergistic.", "Bold to put a hockey-stick chart in a recession.",
  "Loved the pie chart. Hungry now.", "Risk section needs more than 'what could go wrong?'",
];
const PENALTY_REASONS: [string, number][] = [
  ["Exceeded time limit", 5], ["Late deck submission", 3], ["Missing team member at presentation", 2],
  ["Deck submitted after deadline", 10], ["Exceeded slide limit", 4], ["Used outside research (closed case)", 8],
];

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

const HASH = "$2b$10$seedseedseedseedseedseOq8mR0yq3Vt1Hk2QmT5x9cJ7bN4aW6e";

const usedUsernames = new Set(userAccountSeed.map((u) => u.username));
const usedEmails = new Set(userAccountSeed.map((u) => u.email));
let accountId = nextId(userAccountSeed, "accountId");

export const genUserAccount: (typeof s.userAccount.$inferInsert)[] = [];
/** Creates a user account and returns its id. Sponsor contacts pass their company's email domain. */
function newAccount(accountType: (typeof s.ACCOUNT_TYPES)[number], domain = "example.com"): number {
  const firstName = pick(FIRST);
  const lastName = pick(LAST);
  const base = `${firstName[0]}${lastName}`.toLowerCase().replace(/[^a-z]/g, "");
  let username = base;
  for (let n = 2; usedUsernames.has(username); n++) username = `${base}${n}`;
  usedUsernames.add(username);
  let email = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, "") + `@${domain}`;
  for (let n = 2; usedEmails.has(email); n++) email = email.replace(/\d*@/, `${n}@`);
  usedEmails.add(email);
  const createdAt = utc("2026-01-05", int(0, 60 * 24 * 60));
  genUserAccount.push({
    accountId,
    accountType,
    username,
    email,
    passwordHash: HASH,
    firstName,
    lastName,
    phone: chance(0.6) ? `${pick(["416", "647", "905", "519", "613"])}-555-${String(int(0, 9999)).padStart(4, "0")}` : null,
    createdAt,
    lastLogin: chance(0.8) ? new Date(createdAt.getTime() + int(1, 60 * 24 * 20) * 60_000) : null,
  });
  return accountId++;
}

// Schools
export const genSchool: (typeof s.school.$inferInsert)[] = [];
for (let id = nextId(schoolSeed, "schoolId"), i = 0; id <= COUNTS.schools; id++, i++) {
  const [name, city] = SCHOOLS[i % SCHOOLS.length]!;
  genSchool.push({ schoolId: id, name, city });
}
const schoolIds = [...schoolSeed, ...genSchool].map((x) => x.schoolId!);

// Teams
const usedTeamNames = new Set(teamSeed.map((t) => t.teamName));
export const genTeam: (typeof s.team.$inferInsert)[] = [];
for (let id = nextId(teamSeed, "teamId"); id <= COUNTS.teams; id++) {
  const pun = PUNS.find((x) => !usedTeamNames.has(x));
  let name = pun ?? `${pick(ADJ)} ${pick(NOUN)}`;
  for (let n = 2; usedTeamNames.has(name); n++) name = name.replace(/ \d+$/, "") + ` ${n}`;
  usedTeamNames.add(name);
  genTeam.push({ teamId: id, teamName: name });
}

// Competitors: 3-4 per generated team, all from the same school.
export const genCompetitor: (typeof s.competitor.$inferInsert)[] = [];
for (const t of genTeam) {
  const schoolId = pick(schoolIds);
  for (let k = int(3, 4); k > 0; k--) {
    genCompetitor.push({
      accountId: newAccount("competitor"),
      schoolId: chance(0.85) ? schoolId : pick(schoolIds),
      teamId: t.teamId!,
      program: pick(PROGRAMS),
      yearOfStudy: int(1, 5),
    });
  }
}

// Departments and organizers
export const genDepartment: (typeof s.department.$inferInsert)[] = [];
for (let id = nextId(departmentSeed, "departmentId"), i = 0; id <= COUNTS.departments; id++, i++) {
  const [departmentName, description] = DEPARTMENTS[i]!;
  genDepartment.push({ departmentId: id, departmentName, description });
}
const allDepartments = [...departmentSeed, ...genDepartment];

export const genOrganizer: (typeof s.organizer.$inferInsert)[] = [];
for (let i = 0; i < COUNTS.organizers; i++) {
  const d = pick(allDepartments);
  genOrganizer.push({
    accountId: newAccount("organizer"),
    departmentId: d.departmentId!,
    position: `${d.departmentName} ${pick(POSITIONS)}`,
  });
}

// Sponsor tiers and sponsors (amount always meets the tier minimum)
export const genSponsorTier: (typeof s.sponsorTier.$inferInsert)[] = TIERS.map((t, i) => ({
  tierId: nextId(sponsorTierSeed, "tierId") + i,
  tierName: t.tierName,
  minAmount: money(t.minAmount),
  boothIncluded: t.boothIncluded,
  judgeSeats: t.judgeSeats,
}));
const allTiers = [...sponsorTierSeed, ...genSponsorTier];

const usedCompanies = new Set(sponsorSeed.map((x) => x.companyName));
// Each sponsor is a user account: its contact person, with an email at the company's domain.
export const genSponsor: (typeof s.sponsor.$inferInsert)[] = [];
for (let i = sponsorSeed.length; i < COUNTS.sponsors; i++) {
  let companyName = SPONSOR_PUNS.find((x) => !usedCompanies.has(x)) ?? `${pick(CO_A)} ${pick(CO_B)}`;
  for (let n = 2; usedCompanies.has(companyName); n++) companyName = `${pick(CO_A)} ${pick(CO_B)}`;
  usedCompanies.add(companyName);
  const tier = pick(allTiers);
  const min = Number(tier.minAmount);
  const slug = companyName.toLowerCase().replace(/[^a-z]+/g, "");
  genSponsor.push({
    accountId: newAccount("sponsor", `${slug}.example.com`),
    tierId: tier.tierId!,
    companyName,
    amount: money(min + int(0, 20) * Math.max(250, Math.round(min / 10))),
    signedDate: chance(0.9) ? utc("2025-10-01", int(0, 160) * 24 * 60).toISOString().slice(0, 10) : null,
  });
}
const sponsorIds = [...sponsorSeed, ...genSponsor].map((x) => x.accountId!);

// Judges (about 20% independent)
export const genJudge: (typeof s.judge.$inferInsert)[] = [];
for (let i = 0; i < COUNTS.judges; i++) {
  genJudge.push({
    accountId: newAccount("judge"),
    sponsorId: chance(0.2) ? null : pick(sponsorIds),
    jobTitle: pick(JOB_TITLES),
  });
}

// Rooms
export const genRoom: (typeof s.room.$inferInsert)[] = [];
const usedRooms = new Set(roomSeed.map((r) => `${r.building}|${r.roomNumber}`));
for (let id = nextId(roomSeed, "roomId"); id <= COUNTS.rooms; id++) {
  let building: string, roomNumber: string;
  do {
    building = pick(BUILDINGS);
    roomNumber = String(int(1, 4) * 1000 + int(1, 199));
  } while (usedRooms.has(`${building}|${roomNumber}`));
  usedRooms.add(`${building}|${roomNumber}`);
  genRoom.push({ roomId: id, building, roomNumber, capacity: pick([30, 40, 60, 80, 120, 200]) });
}
const roomIds = [...roomSeed, ...genRoom].map((r) => r.roomId!);

// Shifts on event day, 07:00-19:00, 1-5 hours long
const organizerIds = genOrganizer.map((o) => o.accountId!);
export const genShift: (typeof s.shift.$inferInsert)[] = [];
for (let id = nextId(shiftSeed, "shiftId"); id <= COUNTS.shifts; id++) {
  const start = int(7 * 2, 17 * 2) * 30; // half-hour slots
  const length = int(2, 10) * 30;
  genShift.push({
    shiftId: id,
    organizerId: pick(organizerIds),
    roomId: pick(roomIds),
    shiftRole: pick(SHIFT_ROLES),
    startTime: utc(EVENT_DAY, start),
    endTime: utc(EVENT_DAY, Math.min(start + length, 20 * 60)),
  });
}

// Presentations: every generated team in round 1; some go to round 2.
const [prelim, final] = roundSeed;
const roundWindow = (r: typeof prelim) => [r!.startTime!.getTime(), r!.endTime!.getTime()] as const;
export const genPresentation: (typeof s.presentation.$inferInsert)[] = [];
let presentationId = nextId(presentationSeed, "presentationId");
for (const t of genTeam) {
  genPresentation.push({ presentationId: presentationId++, teamId: t.teamId!, roundId: prelim!.roundId!, roomId: pick(roomIds) });
}
const alreadyInFinal = new Set(presentationSeed.filter((p) => p.roundId === final!.roundId).map((p) => p.teamId));
const finalists = shuffle(genTeam.map((t) => t.teamId!)).slice(0, COUNTS.finalists - alreadyInFinal.size);
const finalRooms = shuffle(roomIds).slice(0, 4);
for (const teamId of finalists) {
  genPresentation.push({ presentationId: presentationId++, teamId, roundId: final!.roundId!, roomId: pick(finalRooms) });
}

// Judge assignments: distinct judges per presentation, scored inside the round window.
const judgeIds = [...judgeSeed, ...genJudge].map((j) => j.accountId!);
export const genJudgeAssignment: (typeof s.judgeAssignment.$inferInsert)[] = [];
let assignmentId = nextId(judgeAssignmentSeed, "assignmentId");
for (const p of genPresentation) {
  const isFinal = p.roundId === final!.roundId;
  const [from, to] = roundWindow(isFinal ? final : prelim);
  const quality = int(55, 92); // team's "true" quality, judges score around it
  for (const judgeId of shuffle(judgeIds).slice(0, isFinal ? COUNTS.judgesPerFinal : COUNTS.judgesPerPrelim)) {
    const pending = chance(0.03);
    genJudgeAssignment.push({
      assignmentId: assignmentId++,
      judgeId,
      presentationId: p.presentationId!,
      score: pending ? null : Math.max(0, Math.min(100, quality + int(-10, 10))),
      comment: pending || chance(0.4) ? null : pick(COMMENTS),
      submittedAt: pending ? null : new Date(from + rand() * (to - from)),
    });
  }
}

// Penalties on roughly 15% of generated presentations
export const genPenalty: (typeof s.penalty.$inferInsert)[] = [];
let penaltyId = nextId(penaltySeed, "penaltyId");
for (const p of genPresentation) {
  if (!chance(0.15)) continue;
  const [reason, points] = pick(PENALTY_REASONS);
  genPenalty.push({ penaltyId: penaltyId++, presentationId: p.presentationId!, reason, pointsDeducted: points });
}

// ---------------------------------------------------------------------------
// Case alignment. Everything above is left exactly as generated (same random draws),
// then adjusted so the data matches the figures in the case:
//   1,047 competitors · 30 independent judges · finals judged by panels of five
//   (1,386 expected scores, 41 still missing) · the 40 best preliminary results advance
//   · only first/second/third place carry a placement · prizes worth $148,250 in all.
// ---------------------------------------------------------------------------

const CASE = { competitors: 1047, independentJudges: 30, prizePool: 148_250 };

// 1,047 competitors: drop the last member of the first few four-member teams (teams keep 3).
{
  const members = new Map<number, typeof genCompetitor>();
  for (const c of genCompetitor) members.set(c.teamId!, [...(members.get(c.teamId!) ?? []), c]);
  const extra = 8 /* hand-written competitors */ + genCompetitor.length - CASE.competitors;
  const drop = new Set(
    [...members.values()].filter((m) => m.length === 4).slice(0, Math.max(0, extra)).map((m) => m[3]!.accountId!),
  );
  genCompetitor.splice(0, genCompetitor.length, ...genCompetitor.filter((c) => !drop.has(c.accountId!)));
  genUserAccount.splice(0, genUserAccount.length, ...genUserAccount.filter((u) => !drop.has(u.accountId!)));
}

// 30 independent judges: make a few sponsored judges independent.
{
  let independent = [...judgeSeed, ...genJudge].filter((j) => j.sponsorId == null).length;
  for (const j of genJudge) {
    if (independent >= CASE.independentJudges) break;
    if (j.sponsorId != null) {
      j.sponsorId = null;
      independent++;
    }
  }
}

// Finals are judged by panels of five. The two hand-written finals (presentations 5 and 6)
// have two judges each, so move three scored preliminary assignments onto each; those six
// preliminary panels keep three judges ("usually four"), and the totals stay 1,386 / 41.
{
  const allAssignments = [...judgeAssignmentSeed, ...genJudgeAssignment];
  const handFinals = presentationSeed.filter((p) => p.roundId === final!.roundId).map((p) => p.presentationId!);
  const prelimIds = new Set(genPresentation.filter((p) => p.roundId === prelim!.roundId).map((p) => p.presentationId!));
  const donors = [...prelimIds]
    .reverse()
    .map((id) => genJudgeAssignment.filter((a) => a.presentationId === id))
    .filter((panel) => panel.length === COUNTS.judgesPerPrelim && panel.every((a) => a.score !== null));
  const [finalStart] = roundWindow(final);
  let donor = 0;
  for (const pid of handFinals) {
    const panel = allAssignments.filter((a) => a.presentationId === pid);
    const seated = new Set(panel.map((a) => a.judgeId));
    const scored = panel.filter((a) => a.score !== null).map((a) => a.score!);
    const base = Math.round(scored.reduce((x, y) => x + y, 0) / Math.max(1, scored.length));
    for (let k = 0, offsets = [1, -2, 2]; panel.length + k < COUNTS.judgesPerFinal; donor++) {
      const a = donors[donor]!.find((x) => !seated.has(x.judgeId))!;
      seated.add(a.judgeId);
      a.presentationId = pid;
      a.score = Math.max(0, Math.min(100, base + offsets[k]!));
      a.comment = null;
      a.submittedAt = new Date(finalStart + (40 + 60 * handFinals.indexOf(pid) + k) * 60_000);
      k++;
    }
  }
}

// The 40 best preliminary results advance. A result is the harshness-adjusted average of
// the team's judges' scores minus its penalties (the same rule as backend/queries/q1.sql):
// harshness = a judge's average of (score - co-panelists' average), adjusted = score - harshness.
const allPresentations = [...presentationSeed, ...genPresentation];
const results = (() => {
  const assignments = [...judgeAssignmentSeed, ...genJudgeAssignment].filter((a) => a.score != null);
  const byPresentation = new Map<number, number[]>();
  for (const a of assignments) byPresentation.set(a.presentationId!, [...(byPresentation.get(a.presentationId!) ?? []), a.score!]);
  const gaps = new Map<number, number[]>();
  for (const a of assignments) {
    const panel = byPresentation.get(a.presentationId!)!;
    if (panel.length < 2) continue;
    const others = (panel.reduce((x, y) => x + y, 0) - a.score!) / (panel.length - 1);
    gaps.set(a.judgeId!, [...(gaps.get(a.judgeId!) ?? []), a.score! - others]);
  }
  const harshness = new Map([...gaps].map(([j, g]) => [j, g.reduce((x, y) => x + y, 0) / g.length]));
  const penalties = new Map<number, number>();
  for (const pe of [...penaltySeed, ...genPenalty]) penalties.set(pe.presentationId!, (penalties.get(pe.presentationId!) ?? 0) + pe.pointsDeducted!);
  const net = new Map<number, number>();
  for (const p of allPresentations) {
    const adjusted = assignments.filter((a) => a.presentationId === p.presentationId).map((a) => a.score! - (harshness.get(a.judgeId!) ?? 0));
    if (adjusted.length) net.set(p.presentationId!, adjusted.reduce((x, y) => x + y, 0) / adjusted.length - (penalties.get(p.presentationId!) ?? 0));
  }
  return net;
})();
const ranked = (roundId: number) =>
  allPresentations
    .filter((p) => p.roundId === roundId && results.has(p.presentationId!))
    .sort((a, b) => results.get(b.presentationId!)! - results.get(a.presentationId!)! || a.presentationId! - b.presentationId!)
    .map((p) => p.teamId!);

{
  const advancing = ranked(prelim!.roundId!).slice(0, COUNTS.finalists);
  const finalPresentations = allPresentations.filter((p) => p.roundId === final!.roundId);
  const keep = new Set(finalPresentations.map((p) => p.teamId).filter((t) => advancing.includes(t!)));
  const incoming = advancing.filter((t) => !keep.has(t));
  for (const p of finalPresentations) if (!keep.has(p.teamId)) p.teamId = incoming.shift()!;
}

/** Final round, first to third: they win the placed prizes (prizeSeed rows with a placement). */
export const podium = ranked(final!.roundId!).slice(0, 3);

// Prizes: only the hand-written podium prizes carry a placement; these are awarded
// separately (most to a finalist, a few still unawarded). Cash values add up to the
// case's $148,250 prize pool.
const finalTeamIds = allPresentations.filter((p) => p.roundId === final!.roundId).map((p) => p.teamId!);
export const genPrize: (typeof s.prize.$inferInsert)[] = [];
for (let id = nextId(prizeSeed, "prizeId"); id <= COUNTS.prizes; id++) {
  genPrize.push({
    prizeId: id,
    sponsorId: pick(sponsorIds),
    winningTeamId: chance(0.85) ? pick(finalTeamIds) : null,
    prizeName: pick(PRIZE_NAMES),
    placement: null,
    cashValue: money(int(1, 40) * 125),
  });
}
{
  const cents = (v: string | null | undefined) => Math.round(Number(v ?? 0) * 100);
  let gap = CASE.prizePool * 100 - [...prizeSeed, ...genPrize].reduce((t, p) => t + cents(p.cashValue), 0);
  for (let i = 0; gap !== 0; i = (i + 1) % genPrize.length) {
    const step = Math.sign(gap) * Math.min(Math.abs(gap), 25_000); // $250 at a time
    const next = cents(genPrize[i]!.cashValue) + step;
    if (next >= 12_500) {
      genPrize[i]!.cashValue = money(next / 100);
      gap -= step;
    }
  }
}
