import { timingSafeEqual } from "node:crypto";
import {
  scanNotifications,
  dispatchNotifications,
} from "@/modules/notifications/dispatch";
import { failure, ok } from "@/lib/http";
export const maxDuration = 60;
export async function GET(req: Request) {
  const expected = `Bearer ${process.env.CRON_SECRET || ""}`;
  const actual = req.headers.get("authorization") || "";
  if (
    !process.env.CRON_SECRET ||
    Buffer.byteLength(actual) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  )
    return new Response("Unauthorized", { status: 401 });
  try {
    await scanNotifications();
    return ok(await dispatchNotifications());
  } catch (e) {
    return failure(e);
  }
}
