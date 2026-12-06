import type { sponsor } from "../src/db/schema";

export const sponsorSeed: (typeof sponsor.$inferInsert)[] = [
  { sponsorId: 1, tierId: 1, companyName: "Bank of Mom & Dad", contactEmail: "allowance@bankofmomanddad.example.com", amount: "15000.00", signedDate: "2026-01-12" },
  { sponsorId: 2, tierId: 2, companyName: "McKinsey & Comfy", contactEmail: "partners@mckinseyandcomfy.example.com", amount: "7500.00", signedDate: "2026-01-20" },
  { sponsorId: 3, tierId: 2, companyName: "Loonie Tunes Capital", contactEmail: "community@loonietunes.example.com", amount: "5000.00", signedDate: "2026-02-02" },
  { sponsorId: 4, tierId: 3, companyName: "Toonie Trust", contactEmail: null, amount: "1500.00", signedDate: null },
];
