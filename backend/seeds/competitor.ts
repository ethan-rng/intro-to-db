import type { competitor } from "../src/db/schema";

export const competitorSeed: (typeof competitor.$inferInsert)[] = [
  { accountId: 1, schoolId: 1, teamId: 1, program: "Commerce", yearOfStudy: 3 },
  { accountId: 2, schoolId: 1, teamId: 1, program: "Finance", yearOfStudy: 2 },
  { accountId: 3, schoolId: 2, teamId: 2, program: "Business Administration (HBA)", yearOfStudy: 4 },
  { accountId: 4, schoolId: 2, teamId: 2, program: "Accounting", yearOfStudy: 3 },
  { accountId: 5, schoolId: 3, teamId: 3, program: "Commerce", yearOfStudy: 2 },
  { accountId: 6, schoolId: 3, teamId: 3, program: "Economics", yearOfStudy: 1 },
  { accountId: 7, schoolId: 1, teamId: 4, program: "Actuarial Science", yearOfStudy: 4 },
  { accountId: 8, schoolId: 2, teamId: 4, program: "Marketing", yearOfStudy: 3 },
];
