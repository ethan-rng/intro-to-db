import type { judge } from "../src/db/schema";

// Judge 15 is independent (no sponsor).
export const judgeSeed: (typeof judge.$inferInsert)[] = [
  { accountId: 12, sponsorId: 1, jobTitle: "Partner" },
  { accountId: 13, sponsorId: 2, jobTitle: "Engagement Manager" },
  { accountId: 14, sponsorId: 3, jobTitle: "VP, Equity Research" },
  { accountId: 15, sponsorId: null, jobTitle: "Professor of Finance" },
];
