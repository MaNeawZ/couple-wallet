import * as webpush from "web-push";
import { database } from "@/db";
import { bangkokDate, cycle } from "@/lib/domain";
import { FinanceService } from "@/modules/finance/service";
export function quiet(hour: number, start: number, end: number) {
  return start === end
    ? false
    : start < end
      ? hour >= start && hour < end
      : hour >= start || hour < end;
}
export async function scanNotifications() {
  const service = new FinanceService(database);
  const today = bangkokDate();
  const { rows: users } = await database.query(
    "SELECT id,household_id,email,name FROM users",
  );
  for (const u of users) {
    const a = {
      id: u.id,
      householdId: u.household_id,
      email: u.email,
      name: u.name,
    };
    const plans = await service.plans(a);
    const {
      rows: [cs],
    } = await database.query(
      "SELECT start_day FROM financial_cycles WHERE household_id=$1 AND owner_id=$2 AND visibility='PERSONAL' AND effective_date<=$3 ORDER BY effective_date DESC,created_at DESC LIMIT 1",
      [a.householdId, a.id, today],
    );
    const period = cycle(today, cs?.start_day || 1);
    await database.atomic(async (tx) => {
      for (const p of plans) {
        if (p.archived || p.paused) continue;
        if (
          p.kind === "RECURRING" &&
          p.next_due <= bangkokDate(new Date(Date.now() + 3 * 86400000)) &&
          (!p.end_date || p.next_due <= p.end_date)
        )
          await service.notify(
            tx,
            a.id,
            "RECURRING",
            p.next_due < today
              ? "มีค่าใช้จ่ายประจำเกินกำหนด"
              : "มีค่าใช้จ่ายประจำใกล้ครบกำหนด",
            `due:${a.id}:${p.id}:${p.next_due}`,
            "/recurring",
          );
        if (
          p.kind === "BUDGET" &&
          p.start_date <= today &&
          (!p.end_date || p.end_date >= today)
        ) {
          const percent = Number(p.spent) / Number(p.amount);
          const level = percent >= 1 ? 100 : percent >= 0.8 ? 80 : 0;
          if (level)
            await service.notify(
              tx,
              a.id,
              "BUDGET",
              `งบประมาณใช้ถึง ${level}% แล้ว`,
              `budget:${a.id}:${p.id}:${level}`,
              "/budgets",
            );
        }
      }
      for (const w of await service.wallets(a)) {
        if (w.archived) continue;
        if (
          w.type === "SHARED_FUND" &&
          Number(w.balance) < Number(w.minimum_balance)
        )
          await service.notify(
            tx,
            a.id,
            "LOW_FUND",
            "เงินกองกลางต่ำกว่าเกณฑ์ที่กำหนด",
            `fund:${a.id}:${w.id}:${period.start}`,
            "/shared",
          );
        if (w.type === "CREDIT_CARD" && w.due_day && Number(w.balance) < 0) {
          const day = Number(today.slice(-2));
          if (w.due_day >= day && w.due_day - day <= 3)
            await service.notify(
              tx,
              a.id,
              "CREDIT_CARD",
              "ใกล้ถึงกำหนดชำระบัตรเครดิต",
              `card:${a.id}:${w.id}:${today.slice(0, 7)}`,
              "/wallets",
            );
        }
      }
    });
  }
}
export async function dispatchNotifications() {
  if (
    !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    !process.env.VAPID_PRIVATE_KEY ||
    !process.env.VAPID_SUBJECT
  )
    return { sent: 0, configured: false };
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  );
  let sent = 0;
  // Locks prevent parallel cron deliveries. Per-device duplicate tags collapse retry notifications.
  await database.atomic(async (tx) => {
    const { rows } = await tx.query(
      "SELECT o.id,o.attempts,n.id AS notification_id,n.user_id,n.type,n.href,s.preferences FROM notification_outbox o JOIN notifications n ON n.id=o.notification_id LEFT JOIN settings s ON s.user_id=n.user_id WHERE o.completed_at IS NULL AND o.available_at<=now() AND o.attempts<8 ORDER BY o.created_at LIMIT 30 FOR UPDATE OF o SKIP LOCKED",
    );
    for (const n of rows) {
      const pref = n.preferences || {};
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Bangkok",
          hour: "2-digit",
          hourCycle: "h23",
        }).format(new Date()),
      );
      if (pref.pushEnabled !== true || pref.disabledTypes?.includes(n.type)) {
        await tx.query(
          "UPDATE notification_outbox SET completed_at=now() WHERE id=$1",
          [n.id],
        );
        continue;
      }
      if (quiet(hour, pref.quietStart ?? 22, pref.quietEnd ?? 7)) {
        await tx.query(
          "UPDATE notification_outbox SET available_at=now()+interval '1 hour' WHERE id=$1",
          [n.id],
        );
        continue;
      }
      const { rows: subs } = await tx.query(
        "SELECT id,subscription FROM push_subscriptions WHERE user_id=$1",
        [n.user_id],
      );
      let retry = false;
      for (const s of subs) {
        try {
          await webpush.sendNotification(
            s.subscription,
            JSON.stringify({
              title: "Couple Wallet",
              body: "มีการแจ้งเตือนใหม่ เปิดแอปเพื่อดูรายละเอียด",
              url: n.href,
              tag: n.notification_id,
            }),
            { TTL: 86400 },
          );
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410)
            await tx.query("DELETE FROM push_subscriptions WHERE id=$1", [
              s.id,
            ]);
          else retry = true;
        }
      }
      await tx.query(
        "UPDATE notification_outbox SET attempts=attempts+1,available_at=now()+interval '1 hour',completed_at=CASE WHEN $2 THEN NULL ELSE now() END WHERE id=$1",
        [n.id, retry],
      );
    }
  });
  return { sent, configured: true };
}
