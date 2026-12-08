import type { userAccount } from "../src/db/schema";

// Accounts 1-8: competitors, 9-11: organizers, 12-15: judges, 16-19: sponsors.
// passwordHash is a placeholder bcrypt-shaped string, not a real password.
const HASH = "$2b$10$seedseedseedseedseedseOq8mR0yq3Vt1Hk2QmT5x9cJ7bN4aW6e";

export const userAccountSeed: (typeof userAccount.$inferInsert)[] = [
  { accountId: 1, accountType: "competitor", username: "apatel", email: "aisha.patel@example.com", passwordHash: HASH, firstName: "Aisha", lastName: "Patel", phone: "416-555-0101" },
  { accountId: 2, accountType: "competitor", username: "mchen", email: "marcus.chen@example.com", passwordHash: HASH, firstName: "Marcus", lastName: "Chen", phone: "416-555-0102" },
  { accountId: 3, accountType: "competitor", username: "sokafor", email: "sofia.okafor@example.com", passwordHash: HASH, firstName: "Sofia", lastName: "Okafor" },
  { accountId: 4, accountType: "competitor", username: "lnguyen", email: "liam.nguyen@example.com", passwordHash: HASH, firstName: "Liam", lastName: "Nguyen", phone: "647-555-0104" },
  { accountId: 5, accountType: "competitor", username: "pgarcia", email: "priya.garcia@example.com", passwordHash: HASH, firstName: "Priya", lastName: "Garcia" },
  { accountId: 6, accountType: "competitor", username: "jkim", email: "jordan.kim@example.com", passwordHash: HASH, firstName: "Jordan", lastName: "Kim", phone: "905-555-0106" },
  { accountId: 7, accountType: "competitor", username: "ebrown", email: "elena.brown@example.com", passwordHash: HASH, firstName: "Elena", lastName: "Brown" },
  { accountId: 8, accountType: "competitor", username: "dsingh", email: "dev.singh@example.com", passwordHash: HASH, firstName: "Dev", lastName: "Singh", phone: "905-555-0108" },
  { accountId: 9, accountType: "organizer", username: "rmorales", email: "rosa.morales@example.com", passwordHash: HASH, firstName: "Rosa", lastName: "Morales", phone: "416-555-0109" },
  { accountId: 10, accountType: "organizer", username: "twilson", email: "theo.wilson@example.com", passwordHash: HASH, firstName: "Theo", lastName: "Wilson" },
  { accountId: 11, accountType: "organizer", username: "nahmed", email: "nadia.ahmed@example.com", passwordHash: HASH, firstName: "Nadia", lastName: "Ahmed", phone: "647-555-0111" },
  { accountId: 12, accountType: "judge", username: "gfischer", email: "greta.fischer@example.com", passwordHash: HASH, firstName: "Greta", lastName: "Fischer" },
  { accountId: 13, accountType: "judge", username: "olopez", email: "omar.lopez@example.com", passwordHash: HASH, firstName: "Omar", lastName: "Lopez" },
  { accountId: 14, accountType: "judge", username: "hsato", email: "hana.sato@example.com", passwordHash: HASH, firstName: "Hana", lastName: "Sato" },
  { accountId: 15, accountType: "judge", username: "bwright", email: "ben.wright@example.com", passwordHash: HASH, firstName: "Ben", lastName: "Wright", phone: "416-555-0115" },
  { accountId: 16, accountType: "sponsor", username: "cmartin", email: "allowance@bankofmomanddad.example.com", passwordHash: HASH, firstName: "Claire", lastName: "Martin", phone: "416-555-0116" },
  { accountId: 17, accountType: "sponsor", username: "rdesai", email: "partners@mckinseyandcomfy.example.com", passwordHash: HASH, firstName: "Ravi", lastName: "Desai" },
  { accountId: 18, accountType: "sponsor", username: "mtremblay", email: "community@loonietunes.example.com", passwordHash: HASH, firstName: "Maude", lastName: "Tremblay", phone: "519-555-0118" },
  { accountId: 19, accountType: "sponsor", username: "kobrien", email: "kevin.obrien@toonietrust.example.com", passwordHash: HASH, firstName: "Kevin", lastName: "O'Brien" },
];
