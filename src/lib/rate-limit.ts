import { database } from "@/db";
import { ensure } from "./domain";
export async function rateLimit(userId: string, endpoint: string, limit = 60) {
  const {
    rows: [r],
  } = await database.query(
    `INSERT INTO rate_limits(key,"window",count) VALUES($1,date_trunc('minute',now()),1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_limits."window"=date_trunc('minute',now()) THEN rate_limits.count+1 ELSE 1 END,"window"=date_trunc('minute',now()) RETURNING count`,
    [`${userId}:${endpoint}`],
  );
  ensure(r.count <= limit, "คุณทำรายการถี่เกินไป กรุณารอสักครู่", "RATE_LIMITED", 429);
}
