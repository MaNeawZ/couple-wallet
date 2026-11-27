import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";
neonConfig.webSocketConstructor = ws;
export type Row = Record<string, any>; // SQL rows are validated at application boundaries.
export interface SqlClient {
  query<T extends Row = Row>(
    text: string,
    values?: unknown[],
  ): Promise<{ rows: T[] }>;
}
export interface Database extends SqlClient {
  atomic<T>(fn: (tx: SqlClient) => Promise<T>): Promise<T>;
}
let pool: Pool | undefined;
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_NOT_CONFIGURED");
  return (pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
  }));
}
export function getDrizzle() {
  return drizzle(getPool(), { schema });
}
export const database: Database = {
  async query(text, values) {
    return getPool().query(text, values);
  },
  async atomic(fn) {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const value = await fn(client);
      await client.query("COMMIT");
      return value;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },
};
