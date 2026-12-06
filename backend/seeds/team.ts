import type { team } from "../src/db/schema";

export const teamSeed: (typeof team.$inferInsert)[] = [
  { teamId: 1, teamName: "Liquid Assets" },
  { teamId: 2, teamName: "The Bull Market" },
  { teamId: 3, teamName: "Index Fund Fanatics" },
  { teamId: 4, teamName: "Foreign Exchange Students" },
];
