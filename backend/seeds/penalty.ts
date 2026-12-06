import type { penalty } from "../src/db/schema";

export const penaltySeed: (typeof penalty.$inferInsert)[] = [
  { penaltyId: 1, presentationId: 4, reason: "Exceeded time limit by 2 minutes", pointsDeducted: 5 },
  { penaltyId: 2, presentationId: 3, reason: "Late deck submission", pointsDeducted: 3 },
];
