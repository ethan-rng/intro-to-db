import type { prize } from "../src/db/schema";

// sponsor_id is the sponsor's account_id. Prize 4 has not been awarded yet (winningTeamId is null).
export const prizeSeed: (typeof prize.$inferInsert)[] = [
  { prizeId: 1, sponsorId: 16, winningTeamId: 2, prizeName: "Grand Prize", placement: 1, cashValue: "3000.00" },
  { prizeId: 2, sponsorId: 17, winningTeamId: 1, prizeName: "Runner Up", placement: 2, cashValue: "1500.00" },
  { prizeId: 3, sponsorId: 18, winningTeamId: 3, prizeName: "Third Place", placement: 3, cashValue: "750.00" },
  { prizeId: 4, sponsorId: 19, winningTeamId: null, prizeName: "Best Excel Wizardry", placement: null, cashValue: "500.00" },
];
