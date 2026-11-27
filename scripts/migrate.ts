import "../src/db";
import { Pool } from "@neondatabase/serverless";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
if (!process.env.DATABASE_URL_UNPOOLED)
  throw new Error(
    "Set DATABASE_URL_UNPOOLED to the direct Neon connection for session advisory migration locking.",
  );
const pool = new Pool({
  connectionString: process.env.DATABASE_URL_UNPOOLED,
  max: 1,
});
const client = await pool.connect();
try {
  await client.query("SELECT pg_advisory_lock(47298302)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS couple_migrations(name text PRIMARY KEY, hash text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  for (const file of (await readdir("src/db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    const sql = await readFile(`src/db/migrations/${file}`, "utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    const {
      rows: [prior],
    } = await client.query("SELECT hash FROM couple_migrations WHERE name=$1", [
      file,
    ]);
    if (prior) {
      if (prior.hash !== hash)
        throw new Error(`Migration changed after applying: ${file}`);
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        "INSERT INTO couple_migrations(name,hash) VALUES($1,$2)",
        [file, hash],
      );
      await client.query("COMMIT");
      console.info(`Applied ${file}`);
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  }
} finally {
  await client.query("SELECT pg_advisory_unlock(47298302)");
  client.release();
  await pool.end();
}
