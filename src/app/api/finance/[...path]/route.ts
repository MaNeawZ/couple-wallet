import { database } from "@/db";
import { requireActor } from "@/lib/auth";
import { FinanceService, scope } from "@/modules/finance/service";
import { ok, failure, checkOrigin } from "@/lib/http";
import { bangkokDate, cycle, ensure } from "@/lib/domain";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { after } from "next/server";
import {
  scanNotifications,
  dispatchNotifications,
} from "@/modules/notifications/dispatch";
const service = new FinanceService(database);
type Context = { params: Promise<{ path: string[] }> };
export const dynamic = "force-dynamic";
export async function GET(req: Request, { params }: Context) {
  try {
    const a = await requireActor();
    const [resource, id] = (await params).path;
    const search = new URL(req.url).searchParams;
    if (resource === "identity") return ok({ id: a.id });
    const view = search.get("view") === "SHARED" ? "SHARED" : "PERSONAL";
    const cycleSetting = (
      await database.query(
        "SELECT start_day FROM financial_cycles WHERE household_id=$1 AND visibility=$2 AND (visibility='SHARED' OR owner_id=$3) AND effective_date<=$4 ORDER BY effective_date DESC,created_at DESC LIMIT 1",
        [a.householdId, view, a.id, bangkokDate()],
      )
    ).rows[0];
    const period = cycle(bangkokDate(), cycleSetting?.start_day || 1);
    const from = z.iso.date().parse(search.get("from") || period.start),
      to = z.iso.date().parse(search.get("to") || period.end);
    if (resource === "bootstrap") {
      const [wallets, categories, plans, members, profile, unread] =
        await Promise.all([
          service.wallets(a),
          database.query(
            `SELECT c.*,(SELECT count(*)::int FROM transactions t WHERE t.category_id=c.id AND t.household_id=$1 AND (t.created_by=$2 OR t.visibility='SHARED') AND t.deleted_at IS NULL) AS usage_count FROM categories c WHERE ${scope("c")} ORDER BY c.sort_order,usage_count DESC,c.name`,
            [a.householdId, a.id],
          ),
          service.plans(a),
          database.query(
            "SELECT id,nickname,name,color,slot FROM users WHERE household_id=$1 ORDER BY slot",
            [a.householdId],
          ),
          database.query(
            "SELECT u.nickname,u.color,h.name AS household_name,s.preferences FROM users u JOIN households h ON h.id=u.household_id LEFT JOIN settings s ON s.user_id=u.id WHERE u.id=$1",
            [a.id],
          ),
          database.query(
            "SELECT count(*)::int count FROM notifications WHERE user_id=$1 AND NOT read",
            [a.id],
          ),
        ]);
      return ok({
        actor: a,
        wallets,
        categories: categories.rows,
        plans,
        members: members.rows,
        profile: profile.rows[0],
        unread: unread.rows[0].count,
        period,
        previousPeriod: await (async () => {
          const date = new Date(
            new Date(period.start + "T00:00:00Z").getTime() - 86400000,
          )
            .toISOString()
            .slice(0, 10);
          const {
            rows: [prior],
          } = await database.query(
            "SELECT start_day FROM financial_cycles WHERE household_id=$1 AND visibility=$2 AND (visibility='SHARED' OR owner_id=$3) AND effective_date<=$4 ORDER BY effective_date DESC,created_at DESC LIMIT 1",
            [a.householdId, view, a.id, date],
          );
          return cycle(date, prior?.start_day || 1);
        })(),
      });
    }
    if (resource === "transactions")
      return ok(
        await service.listTransactions(a, {
          view,
          from: search.has("from") ? from : undefined,
          to: search.has("to") ? to : undefined,
          q: search.get("q") || undefined,
          page: Number(search.get("page") || 1),
          trash: search.get("trash") === "true",
          category: search.get("category") || undefined,
          wallet: search.get("wallet")
            ? z.uuid().parse(search.get("wallet"))
            : undefined,
          type: search.get("type") || undefined,
          favorite: search.get("favorite") === "true",
        }),
      );
    if (resource === "report") {
      ensure(to >= from, "วันสิ้นสุดต้องไม่อยู่ก่อนวันเริ่มต้น");
      const length =
        new Date(to + "T00:00:00Z").getTime() -
        new Date(from + "T00:00:00Z").getTime() +
        86400000;
      const previousTo = new Date(
          new Date(from + "T00:00:00Z").getTime() - 86400000,
        )
          .toISOString()
          .slice(0, 10),
        previousFrom = new Date(
          new Date(from + "T00:00:00Z").getTime() - length,
        )
          .toISOString()
          .slice(0, 10);
      const [current, previous] = await Promise.all([
        service.report(a, view, from, to),
        service.report(a, view, previousFrom, previousTo),
      ]);
      return ok({ ...current, previous, previousFrom, previousTo, from, to });
    }
    if (resource === "cycles")
      return ok(
        (
          await database.query(
            `SELECT id,start_day,visibility,effective_date,created_at FROM financial_cycles c WHERE ${scope("c")} ORDER BY effective_date DESC,created_at DESC`,
            [a.householdId, a.id],
          )
        ).rows,
      );
    if (resource === "debt") return ok(await service.debt(a));
    if (resource === "shared-summary")
      return ok(
        (
          await database.query(
            "SELECT t.created_by,coalesce(sum(t.amount) FILTER(WHERE t.type='CONTRIBUTION'),0)::text contribution,coalesce(sum(t.amount) FILTER(WHERE t.type='FUND_WITHDRAWAL'),0)::text withdrawal,coalesce(sum(t.amount) FILTER(WHERE t.type='EXPENSE' AND w.type='SHARED_FUND'),0)::text fund_spend,coalesce(sum(t.amount) FILTER(WHERE t.type='EXPENSE' AND w.type<>'SHARED_FUND'),0)::text personal_spend FROM transactions t JOIN wallets w ON w.id=t.wallet_id WHERE t.household_id=$1 AND t.visibility='SHARED' AND t.deleted_at IS NULL AND t.transaction_date>=$2::date AT TIME ZONE 'Asia/Bangkok' AND t.transaction_date<($3::date+1) AT TIME ZONE 'Asia/Bangkok' GROUP BY t.created_by",
            [a.householdId, from, to],
          )
        ).rows,
      );
    if (resource === "suggestions") {
      const merchant = z
        .string()
        .max(200)
        .parse(search.get("merchant") || "");
      const {
        rows: [r],
      } = await database.query(
        `SELECT t.category_id,t.wallet_id FROM transactions t JOIN wallets w ON w.id=t.wallet_id WHERE t.household_id=$1 AND t.created_by=$2 AND t.deleted_at IS NULL AND lower(t.merchant)=lower($3) AND t.visibility=$4 AND NOT w.archived AND (w.owner_id=$2 OR w.type='SHARED_FUND') ORDER BY t.transaction_date DESC LIMIT 1`,
        [a.householdId, a.id, merchant, view],
      );
      return ok(r || null);
    }
    if (resource === "favorites")
      return ok(
        (await service.listTransactions(a, { view, favorite: true })).rows,
      );
    if (resource === "notifications")
      return ok(
        (
          await database.query(
            "SELECT id,title,type,href,read,created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100",
            [a.id],
          )
        ).rows,
      );
    if (resource === "audit")
      return ok(
        (
          await database.query(
            "SELECT action,snapshot,created_at FROM audit_logs WHERE actor_id=$1 AND resource_id=$2 ORDER BY created_at DESC LIMIT 100",
            [a.id, z.uuid().parse(id)],
          )
        ).rows,
      );
    if (resource === "storage") {
      const own = (
        await database.query(
          "SELECT coalesce(sum(file_size),0)::text bytes,count(*)::int files FROM attachments WHERE uploaded_by=$1",
          [a.id],
        )
      ).rows[0];
      const total = (
        await database.query(
          "SELECT coalesce(sum(file_size),0)::text bytes FROM attachments",
        )
      ).rows[0];
      const quota = Number(process.env.STORAGE_QUOTA_BYTES || 900_000_000);
      return ok({
        ...own,
        quota,
        nearLimit: Number(total.bytes) >= quota * 0.8,
      });
    }
    if (resource === "devices")
      return ok(
        (
          await database.query(
            "SELECT id,created_at FROM push_subscriptions WHERE user_id=$1 ORDER BY created_at DESC",
            [a.id],
          )
        ).rows,
      );
    if (resource === "saving-history")
      return ok(
        (
          await database.query(
            `SELECT s.id,s.amount,s.created_at FROM savings_contributions s JOIN plans p ON p.id=s.plan_id WHERE p.id=$3 AND ${scope("p")} ORDER BY s.created_at DESC`,
            [a.householdId, a.id, z.uuid().parse(id)],
          )
        ).rows,
      );
    return ok(null, 404);
  } catch (e) {
    return failure(e);
  }
}

export async function POST(req: Request, { params }: Context) {
  try {
    checkOrigin(req);
    const a = await requireActor();
    const [resource, id, action] = (await params).path;
    const body = await req.json();
    if (["transactions", "plans", "push-test"].includes(resource))
      after(async () => {
        try {
          await scanNotifications();
          await dispatchNotifications();
        } catch {
          /* Daily cron retries committed state/outbox without failing financial writes. */
        }
      });
    await rateLimit(a.id, "finance", 100);
    if (resource === "wallets" && !id)
      return ok(await service.createWallet(a, body), 201);
    if (resource === "wallets" && id) {
      if (action === "reconcile") {
        const d = z
          .object({
            target: z.string().regex(/^-?\d{1,15}(\.\d{1,2})?$/),
            note: z.string().trim().min(3).max(2000),
            idempotencyKey: z.uuid(),
          })
          .parse(body);
        return ok(
          await service.reconcileWallet(
            a,
            z.uuid().parse(id),
            d.target,
            d.note,
            d.idempotencyKey,
          ),
        );
      }
      await service.wallet(database, a, z.uuid().parse(id));
      const {
        rows: [w],
      } = await database.query(
        "UPDATE wallets SET archived=$3 WHERE id=$1 AND owner_id=$2 RETURNING id",
        [id, a.id, z.boolean().parse(body.archived)],
      );
      ensure(w, "ไม่พบกระเป๋าที่แก้ไขได้", "NOT_FOUND", 404);
      return ok(w);
    }
    if (resource === "transactions" && !id)
      return ok(await service.createTransaction(a, body), 201);
    if (resource === "transactions" && id && action === "replace")
      return ok(
        await service.replaceTransaction(
          a,
          z.uuid().parse(id),
          body,
          z.number().int().min(1).parse(body.version),
        ),
      );
    if (resource === "transactions" && id)
      return ok(
        await service.mutateTransaction(a, z.uuid().parse(id), action, body),
      );
    if (resource === "plans" && !id)
      return ok(await service.createPlan(a, body), 201);
    if (resource === "plans" && action === "contribute")
      return ok(
        await service.contributeSaving(
          a,
          z.uuid().parse(id),
          z.string().parse(body.amount),
          z.uuid().parse(body.idempotencyKey),
        ),
      );
    if (resource === "plans" && action === "confirm")
      return ok(
        await service.confirmRecurring(
          a,
          z.uuid().parse(id),
          z.iso.date().parse(body.dueDate),
          body,
          body.skip === true,
        ),
      );
    if (resource === "plans" && id) {
      const updates = z
        .object({
          paused: z.boolean().optional(),
          archived: z.boolean().optional(),
        })
        .parse(body);
      const {
        rows: [p],
      } = await database.query(
        "UPDATE plans SET paused=coalesce($3,paused),archived=coalesce($4,archived) WHERE id=$1 AND owner_id=$2 RETURNING id",
        [
          z.uuid().parse(id),
          a.id,
          updates.paused ?? null,
          updates.archived ?? null,
        ],
      );
      ensure(p, "ไม่พบแผนที่แก้ไขได้", "NOT_FOUND", 404);
      return ok(p);
    }
    if (resource === "categories") {
      const d = z
        .object({
          name: z.string().trim().min(1).max(100),
          kind: z.enum(["INCOME", "EXPENSE"]),
          visibility: z.enum(["PERSONAL", "SHARED"]),
          color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
          icon: z
            .enum([
              "tag",
              "coffee",
              "car",
              "home",
              "shopping-bag",
              "heart",
              "gift",
              "briefcase",
            ])
            .default("tag"),
          parentId: z.uuid().optional(),
          archived: z.boolean().default(false),
          sortOrder: z.number().int().min(0).default(0),
        })
        .parse(body);
      if (id) {
        const {
          rows: [old],
        } = await database.query(
          "SELECT visibility,kind FROM categories WHERE id=$1 AND owner_id=$2",
          [z.uuid().parse(id), a.id],
        );
        ensure(old, "ไม่พบหมวดหมู่ที่แก้ไขได้", "NOT_FOUND", 404);
        ensure(
          old.visibility === d.visibility && old.kind === d.kind,
          "กรุณาคงประเภทและการมองเห็นของหมวดหมู่เดิม",
        );
        ensure(id !== d.parentId, "หมวดหมู่ไม่สามารถเป็นหมวดหมู่แม่ของตัวเองได้");
      }
      if (d.parentId)
        await service.category(
          database,
          a,
          d.parentId,
          d.visibility === "SHARED",
        );
      if (id && d.parentId) {
        const { rows: ancestors } = await database.query(
          "WITH RECURSIVE parents AS (SELECT id,parent_id FROM categories WHERE id=$1 UNION SELECT c.id,c.parent_id FROM categories c JOIN parents p ON c.id=p.parent_id) SELECT id FROM parents WHERE id=$2 LIMIT 1",
          [d.parentId, id],
        );
        ensure(!ancestors.length, "หมวดหมู่แม่ที่เลือกทำให้เกิดลำดับวนซ้ำ");
      }
      if (id) {
        const {
          rows: [r],
        } = await database.query(
          "UPDATE categories SET name=$3,color=$4,archived=$5,sort_order=$6,icon=$7,parent_id=$8 WHERE id=$1 AND owner_id=$2 RETURNING id",
          [
            z.uuid().parse(id),
            a.id,
            d.name,
            d.color,
            d.archived,
            d.sortOrder,
            d.icon,
            d.parentId ?? null,
          ],
        );
        ensure(r, "ไม่พบหมวดหมู่ที่แก้ไขได้", "NOT_FOUND", 404);
        return ok(r);
      }
      return ok(
        (
          await database.query(
            "INSERT INTO categories(owner_id,household_id,name,kind,visibility,color,parent_id,sort_order,icon) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
            [
              a.id,
              a.householdId,
              d.name,
              d.kind,
              d.visibility,
              d.color,
              d.parentId ?? null,
              d.sortOrder,
              d.icon,
            ],
          )
        ).rows[0],
      );
    }
    if (resource === "profile") {
      const d = z
        .object({
          nickname: z.string().trim().min(1).max(60),
          color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
          householdName: z.string().trim().min(1).max(100),
        })
        .parse(body);
      await database.atomic(async (tx) => {
        await tx.query("UPDATE users SET nickname=$2,color=$3 WHERE id=$1", [
          a.id,
          d.nickname,
          d.color,
        ]);
        await tx.query("UPDATE households SET name=$2 WHERE id=$1", [
          a.householdId,
          d.householdName,
        ]);
        await service.audit(tx, a, a.id, "PROFILE_UPDATE", d);
      });
      return ok({ saved: true });
    }
    if (resource === "cycle") {
      const d = z
        .object({
          startDay: z.number().int().min(1).max(31),
          visibility: z.enum(["PERSONAL", "SHARED"]),
          effectiveDate: z.iso.date(),
        })
        .parse(body);
      ensure(d.effectiveDate >= bangkokDate(), "วันที่มีผลต้องเป็นวันนี้หรือภายหลัง");
      return ok(
        (
          await database.query(
            "INSERT INTO financial_cycles(household_id,owner_id,visibility,start_day,effective_date) VALUES($1,$2,$3,$4,$5) RETURNING id",
            [a.householdId, a.id, d.visibility, d.startDay, d.effectiveDate],
          )
        ).rows[0],
      );
    }
    if (resource === "preferences") {
      const d = z
        .object({
          quietStart: z.number().int().min(0).max(23).default(22),
          quietEnd: z.number().int().min(0).max(23).default(7),
          pushEnabled: z.boolean().default(false),
          disabledTypes: z.array(z.string().max(40)).max(20).default([]),
        })
        .parse(body);
      await database.query(
        "INSERT INTO settings(user_id,preferences) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET preferences=settings.preferences||EXCLUDED.preferences",
        [a.id, JSON.stringify(d)],
      );
      return ok(d);
    }
    if (resource === "defaults") {
      const d = z
        .object({
          defaultSplit: z.tuple([
            z.number().int().min(0).max(100),
            z.number().int().min(0).max(100),
          ]),
        })
        .refine((v) => v.defaultSplit[0] + v.defaultSplit[1] === 100)
        .parse(body);
      await database.query(
        "INSERT INTO settings(user_id,preferences) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET preferences=settings.preferences||EXCLUDED.preferences",
        [a.id, JSON.stringify(d)],
      );
      return ok(d);
    }
    if (resource === "notifications") {
      await database.query(
        "UPDATE notifications SET read=true WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2::uuid)",
        [a.id, id ? z.uuid().parse(id) : null],
      );
      return ok({ saved: true });
    }
    if (resource === "push") {
      if (body.deviceId) {
        await database.query(
          "DELETE FROM push_subscriptions WHERE user_id=$1 AND id=$2",
          [a.id, z.uuid().parse(body.deviceId)],
        );
        return ok({ saved: true });
      }
      if (action === "delete" || body.remove) {
        await database.query(
          "DELETE FROM push_subscriptions WHERE user_id=$1 AND ($2::text IS NULL OR endpoint=$2)",
          [a.id, body.endpoint || null],
        );
        return ok({ saved: true });
      }
      const d = z
        .object({
          endpoint: z.url(),
          keys: z.object({
            p256dh: z.string().min(20).max(300),
            auth: z.string().min(10).max(100),
          }),
        })
        .parse(body);
      const url = new URL(d.endpoint);
      ensure(
        url.protocol === "https:" &&
          [
            "fcm.googleapis.com",
            "updates.push.services.mozilla.com",
            "web.push.apple.com",
          ].some(
            (host) =>
              url.hostname === host || url.hostname.endsWith("." + host),
          ),
        "ผู้ให้บริการ push ไม่อยู่ในรายการที่รองรับ",
      );
      await database.query(
        "INSERT INTO push_subscriptions(user_id,endpoint,subscription) VALUES($1,$2,$3) ON CONFLICT(endpoint) DO UPDATE SET user_id=EXCLUDED.user_id,subscription=EXCLUDED.subscription",
        [a.id, d.endpoint, JSON.stringify(d)],
      );
      return ok({ saved: true });
    }
    if (resource === "push-test") {
      await database.atomic((tx) =>
        service.notify(
          tx,
          a.id,
          "TEST",
          "การแจ้งเตือนพร้อมใช้งาน",
          `test:${a.id}:${crypto.randomUUID()}`,
        ),
      );
      return ok({ saved: true });
    }
    if (resource === "change-request") {
      const d = z
        .object({
          transactionId: z.uuid(),
          message: z.string().trim().min(1).max(1000),
        })
        .parse(body);
      await database.atomic(async (tx) => {
        const {
          rows: [t],
        } = await tx.query(
          "SELECT id,created_by FROM transactions WHERE id=$1 AND household_id=$2 AND visibility='SHARED' AND deleted_at IS NULL",
          [d.transactionId, a.householdId],
        );
        ensure(t, "ไม่พบรายการ", "NOT_FOUND", 404);
        await tx.query(
          "INSERT INTO change_requests(transaction_id,requested_by,message) VALUES($1,$2,$3)",
          [t.id, a.id, d.message],
        );
        await service.notify(
          tx,
          t.created_by,
          "CHANGE_REQUEST",
          "มีคำขอให้ตรวจสอบรายการร่วมกัน",
          `request:${crypto.randomUUID()}`,
          "/shared",
        );
      });
      return ok({ saved: true });
    }
    if (resource === "duplicate") {
      const d = z
        .object({
          imageHash: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
          qrHash: z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .optional(),
          reference: z.string().max(200).optional(),
          bankCode: z.string().max(30).optional(),
          amount: z
            .string()
            .regex(/^\d+(\.\d{1,2})?$/)
            .optional(),
          date: z.iso.date().optional(),
          merchant: z.string().max(200).optional(),
          excludeId: z.uuid().optional(),
        })
        .parse(body);
      const { rows } = await database.query(
        `SELECT id FROM transactions WHERE household_id=$1 AND deleted_at IS NULL AND (image_hash=$2 OR qr_hash=$3 OR (bank_code=$4 AND reference=$5)) AND ($6::uuid IS NULL OR id<>$6::uuid) LIMIT 1`,
        [
          a.householdId,
          d.imageHash ?? null,
          d.qrHash ?? null,
          d.bankCode ?? null,
          d.reference ?? null,
          d.excludeId ?? null,
        ],
      );
      const { rows: potential } = await database.query(
        `SELECT id FROM transactions t WHERE ${scope("t", "created_by")} AND t.deleted_at IS NULL AND t.amount=$3::numeric AND (t.transaction_date AT TIME ZONE 'Asia/Bangkok')::date=$4::date AND lower(t.merchant)=lower($5) AND ($6::uuid IS NULL OR id<>$6::uuid) LIMIT 1`,
        [
          a.householdId,
          a.id,
          d.amount ?? null,
          d.date ?? null,
          d.merchant ?? null,
          d.excludeId ?? null,
        ],
      );
      return ok({
        duplicate: rows.length > 0,
        potential: potential.length > 0,
        message: rows.length
          ? "มีหลักฐานอ้างอิงนี้ในระบบแล้ว ตรวจสอบหรือเชื่อมโยงรายการเดิม"
          : "",
      });
    }
    return ok(null, 404);
  } catch (e) {
    return failure(e);
  }
}
