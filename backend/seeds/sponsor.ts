import type { sponsor } from "../src/db/schema";

// Each sponsor is a user account (16-19 in user-account.ts): the company's contact person.
export const sponsorSeed: (typeof sponsor.$inferInsert)[] = [
  { accountId: 16, tierId: 1, companyName: "Bank of Mom & Dad", amount: "15000.00", signedDate: "2026-01-12" },
  { accountId: 17, tierId: 2, companyName: "McKinsey & Comfy", amount: "7500.00", signedDate: "2026-01-20" },
  { accountId: 18, tierId: 2, companyName: "Loonie Tunes Capital", amount: "5000.00", signedDate: "2026-02-02" },
  { accountId: 19, tierId: 3, companyName: "Toonie Trust", amount: "1500.00", signedDate: null },
];
