/**
 * Wipes every seeded table and re-inserts the data in seeds/.
 * Run with: npm run db:seed
 * Tables must already exist (npm run db:push or npm run db:migrate first).
 */
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { env } from "../src/env";
import { seeds } from "../seeds";

const BATCH = 500;

async function main() {
  const host = new URL(env.DATABASE_URL).host;
  console.log(`Seeding ${host}...`);

  // One connection for the whole run so FOREIGN_KEY_CHECKS applies to every statement.
  await db.transaction(async (tx) => {
    await tx.execute(sql`SET FOREIGN_KEY_CHECKS = 0`);
    // TRUNCATE (not DELETE) so the "keep at least one" triggers in drizzle/0003 don't fire;
    // it also resets AUTO_INCREMENT.
    for (const { name } of [...seeds].reverse()) {
      await tx.execute(sql`TRUNCATE TABLE ${sql.identifier(name)}`);
    }
    await tx.execute(sql`SET FOREIGN_KEY_CHECKS = 1`);

    for (const { name, table, rows } of seeds) {
      if (rows.length === 0) continue;
      // Batch so a single INSERT stays under the server's max_allowed_packet.
      for (let i = 0; i < rows.length; i += BATCH) {
        await tx.insert(table).values(rows.slice(i, i + BATCH) as never);
      }
      console.log(`  ${name.padEnd(18)} ${rows.length} rows`);
    }
  });

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
