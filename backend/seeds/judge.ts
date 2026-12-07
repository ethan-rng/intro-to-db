import type { judge } from "../src/db/schema";

// Judges are user accounts 12-15. sponsor_id is the sponsor's account_id (16-19); judge 15 is independent.
export const judgeSeed: (typeof judge.$inferInsert)[] = [
  { accountId: 12, sponsorId: 16, jobTitle: "Partner" },
  { accountId: 13, sponsorId: 17, jobTitle: "Engagement Manager" },
  { accountId: 14, sponsorId: 18, jobTitle: "VP, Equity Research" },
  { accountId: 15, sponsorId: null, jobTitle: "Professor of Finance" },
];
