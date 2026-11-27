import type { Database, SqlClient, Row } from "@/db";
import {
  ensure,
  satang,
  decimal,
  ledger,
  split,
  AppError,
  bangkokDate,
  nextDue,
  occurrences,
} from "@/lib/domain";
import { transactionInput, walletInput, planInput } from "@/lib/validation";
import { createHash } from "node:crypto";

export type Actor = {
  id: string;
  householdId: string;
  email: string;
  name: string;
  image?: string | null;
};
export const scope = (alias: string, owner = "owner_id") =>
  `${alias}.household_id=$1::uuid AND (${alias}.${owner}=$2::uuid OR ${alias}.visibility='SHARED')`;
export class FinanceService {
  constructor(public db: Database) {}
  async wallet(tx: SqlClient, actor: Actor, id: string, write = false) {
    const {
      rows: [w],
    } = await tx.query(
      `SELECT * FROM wallets w WHERE w.id=$3 AND ${scope("w")} ${write ? "FOR UPDATE" : ""}`,
      [actor.householdId, actor.id, id],
    );
    ensure(w, "ไม่พบกระเป๋าเงิน", "NOT_FOUND", 404);
    if (write)
      ensure(
        !w.archived && (w.owner_id === actor.id || w.type === "SHARED_FUND"),
        "กระเป๋านี้ไม่พร้อมใช้งาน",
        "FORBIDDEN",
        403,
      );
    return w;
  }
  async category(tx: SqlClient, a: Actor, id?: string, shared = false) {
    if (!id) return;
    const {
      rows: [c],
    } = await tx.query(
      `SELECT * FROM categories c WHERE c.id=$3 AND ${scope("c")} AND NOT c.archived`,
      [a.householdId, a.id, id],
    );
    ensure(c && (!shared || c.visibility === "SHARED"), "หมวดหมู่ไม่พร้อมใช้งาน");
  }
  async audit(
    tx: SqlClient,
    a: Actor,
    id: string,
    action: string,
    snapshot: unknown,
  ) {
    await tx.query(
      "INSERT INTO audit_logs(actor_id,resource_id,action,snapshot) VALUES($1,$2,$3,$4)",
      [a.id, id, action, JSON.stringify(snapshot)],
    );
  }
  async notify(
    tx: SqlClient,
    userId: string,
    type: string,
    title: string,
    key: string,
    href = "/notifications",
  ) {
    const {
      rows: [n],
    } = await tx.query(
      "INSERT INTO notifications(user_id,type,title,dedupe_key,href) VALUES($1,$2,$3,$4,$5) ON CONFLICT(dedupe_key) DO NOTHING RETURNING id",
      [userId, type, title, key, href],
    );
    if (n)
      await tx.query(
        "INSERT INTO notification_outbox(notification_id) VALUES($1)",
        [n.id],
      );
  }
  async createWallet(a: Actor, raw: unknown) {
    const d = walletInput.parse(raw);
    return this.db.atomic(async (tx) => {
      const {
        rows: [w],
      } = await tx.query(
        "INSERT INTO wallets(owner_id,household_id,name,type,visibility,opening_balance,color,bank,credit_limit,closing_day,due_day,minimum_balance,icon) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *",
        [
          a.id,
          a.householdId,
          d.name,
          d.type,
          d.type === "SHARED_FUND" ? "SHARED" : "PERSONAL",
          d.openingBalance,
          d.color,
          d.bank,
          d.creditLimit ?? null,
          d.closingDay ?? null,
          d.dueDay ?? null,
          d.minimumBalance,
          d.icon,
        ],
      );
      await this.audit(tx, a, w.id, "CREATE_WALLET", d);
      return w;
    });
  }
  async reconcileWallet(
    a: Actor,
    id: string,
    target: string,
    note: string,
    key: string,
  ) {
    const normalized = decimal(satang(target));
    ensure(note.trim().length >= 3, "กรุณาระบุเหตุผลในการปรับยอด");
    return this.db.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [old],
      } = await tx.query(
        "SELECT k.resource_id,a.snapshot FROM idempotency_keys k JOIN audit_logs a ON a.resource_id=k.resource_id AND a.action='RECONCILE' WHERE k.user_id=$1 AND k.key=$2",
        [a.id, key],
      );
      if (old) {
        ensure(
          old.snapshot.target === normalized &&
            old.snapshot.note === note &&
            old.snapshot.walletId === id,
          "คำขอซ้ำมีข้อมูลต่างจากเดิม",
          "CONFLICT",
          409,
        );
        return { id: old.resource_id, replayed: true };
      }
      const w = await this.wallet(tx, a, id, true);
      ensure(
        w.owner_id === a.id,
        "ปรับยอดได้เฉพาะกระเป๋าที่คุณสร้าง",
        "FORBIDDEN",
        403,
      );
      const {
        rows: [balance],
      } = await tx.query(
        "SELECT (w.opening_balance+coalesce((SELECT sum(e.amount) FROM wallet_entries e JOIN transactions t ON t.id=e.transaction_id WHERE e.wallet_id=w.id AND t.deleted_at IS NULL),0))::text amount FROM wallets w WHERE id=$1",
        [id],
      );
      const difference = satang(normalized) - satang(balance.amount);
      ensure(difference !== 0n, "ยอดคงเหลือตรงกันแล้ว");
      const result = await this.createTransaction(
        a,
        {
          type: "ADJUSTMENT",
          amount: decimal(difference < 0n ? -difference : difference),
          adjustmentDirection: difference < 0n ? "DECREASE" : "INCREASE",
          walletId: id,
          visibility: w.visibility,
          note,
          description: "ปรับยอดให้ตรงกับยอดจริง",
          transactionDate: new Date().toISOString(),
          idempotencyKey: key,
        },
        tx,
      );
      await this.audit(tx, a, result.id, "RECONCILE", {
        target: normalized,
        note,
        walletId: id,
      });
      return result;
    });
  }
  async wallets(a: Actor) {
    return (
      await this.db.query(
        `SELECT w.*, (w.opening_balance+coalesce((SELECT sum(e.amount) FROM wallet_entries e JOIN transactions t ON t.id=e.transaction_id WHERE e.wallet_id=w.id AND t.deleted_at IS NULL),0))::text AS balance FROM wallets w WHERE ${scope("w")} ORDER BY w.archived,w.created_at`,
        [a.householdId, a.id],
      )
    ).rows;
  }
  async createTransaction(
    a: Actor,
    raw: unknown,
    existingTx?: SqlClient,
  ): Promise<Row> {
    const d = transactionInput.parse(raw);
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(d))
      .digest("hex");
    const run = async (tx: SqlClient) => {
      // Serialize all finance mutations in one household, including refunds and idempotency.
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [prior],
      } = await tx.query(
        "SELECT resource_id,fingerprint FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [a.id, d.idempotencyKey],
      );
      if (prior) {
        ensure(
          prior.fingerprint === fingerprint,
          "คำขอซ้ำมีข้อมูลต่างจากเดิม",
          "CONFLICT",
          409,
        );
        return { id: prior.resource_id, replayed: true };
      }
      const w = await this.wallet(tx, a, d.walletId, true);
      const dest = d.destinationWalletId
        ? await this.wallet(tx, a, d.destinationWalletId, true)
        : undefined;
      const pair = [
        "TRANSFER",
        "CONTRIBUTION",
        "FUND_WITHDRAWAL",
        "CREDIT_CARD_PAYMENT",
      ].includes(d.type);
      ensure(pair === !!dest, "เลือกกระเป๋าปลายทางให้ตรงกับประเภทรายการ");
      if (d.type === "TRANSFER")
        ensure(
          w.owner_id === a.id &&
            dest?.owner_id === a.id &&
            w.type !== "SHARED_FUND" &&
            dest?.type !== "SHARED_FUND" &&
            w.type !== "CREDIT_CARD" &&
            dest?.type !== "CREDIT_CARD",
          "การโอนต้องเป็นบัญชีส่วนตัวที่ไม่ใช่บัตรเครดิต",
        );
      if (d.type === "CONTRIBUTION")
        ensure(
          w.owner_id === a.id &&
            w.type !== "SHARED_FUND" &&
            w.type !== "CREDIT_CARD" &&
            dest?.type === "SHARED_FUND",
          "กรุณาเลือกบัญชีส่วนตัวและกองกลาง",
        );
      if (d.type === "FUND_WITHDRAWAL")
        ensure(
          w.type === "SHARED_FUND" &&
            dest?.owner_id === a.id &&
            dest?.type !== "SHARED_FUND" &&
            dest?.type !== "CREDIT_CARD",
          "กรุณาเลือกกองกลางและบัญชีส่วนตัว",
        );
      if (d.type === "CREDIT_CARD_PAYMENT")
        ensure(
          w.type !== "CREDIT_CARD" &&
            w.type !== "SHARED_FUND" &&
            dest?.type === "CREDIT_CARD" &&
            dest?.owner_id === a.id,
          "บัญชีปลายทางต้องเป็นบัตรเครดิตของคุณ",
        );
      if (d.type === "INCOME")
        ensure(
          w.type !== "CREDIT_CARD" && w.type !== "SHARED_FUND",
          "ประเภทนี้ใช้กับบัญชีส่วนตัวเท่านั้น",
        );
      const visible =
        w.type === "SHARED_FUND" ||
        dest?.type === "SHARED_FUND" ||
        d.type === "SETTLEMENT"
          ? "SHARED"
          : d.visibility;
      if (pair && !["CONTRIBUTION", "FUND_WITHDRAWAL"].includes(d.type))
        ensure(visible === "PERSONAL", "รายการโอนส่วนตัวต้องเป็นส่วนตัว");
      await this.category(tx, a, d.categoryId, visible === "SHARED");
      const { rows: members } = await tx.query(
        "SELECT id,slot FROM users WHERE household_id=$1 ORDER BY slot",
        [a.householdId],
      );
      let splits: Record<string, string> = {};
      if (
        d.type === "EXPENSE" &&
        visible === "SHARED" &&
        w.type !== "SHARED_FUND"
      ) {
        ensure(members.length === 2, "ต้องเข้าสู่ระบบครบทั้งสองบัญชีก่อนหารค่าใช้จ่าย");
        const amounts = d.splitAmounts
          ? d.splitAmounts.map(satang)
          : split(satang(d.amount), d.splitWeights);
        ensure(
          amounts.every((n) => n >= 0n) &&
            amounts[0] + amounts[1] === satang(d.amount),
          "ยอดหารรวมต้องเท่ากับยอดรายการ",
        );
        splits = Object.fromEntries(
          members.map((m, i) => [m.id, decimal(amounts[i])]),
        );
      }
      if (d.type === "REFUND") {
        ensure(d.originalId, "ต้องเลือกรายจ่ายต้นทางของการคืนเงิน");
        const {
          rows: [original],
        } = await tx.query(
          "SELECT * FROM transactions WHERE id=$1 AND created_by=$2 AND deleted_at IS NULL FOR UPDATE",
          [d.originalId, a.id],
        );
        ensure(
          original &&
            original.type === "EXPENSE" &&
            original.wallet_id === w.id &&
            original.visibility === visible,
          "ข้อมูลรายการคืนเงินไม่ตรงกับต้นทาง",
        );
        const {
          rows: [r],
        } = await tx.query(
          "SELECT coalesce(sum(amount),0)::text AS total FROM transactions WHERE original_id=$1 AND type='REFUND' AND deleted_at IS NULL",
          [original.id],
        );
        ensure(
          satang(r.total) + satang(d.amount) <= satang(original.amount),
          "ยอดคืนเงินเกินรายจ่ายเดิม",
        );
        if (Object.keys(original.split_amounts).length) {
          const cumulative = satang(r.total) + satang(d.amount);
          const first =
            (cumulative *
              satang(original.split_amounts[members[0].id] || "0")) /
            satang(original.amount);
          const cumulativeShares = [first, cumulative - first];
          for (let i = 0; i < members.length; i++) {
            const {
              rows: [priorRefunds],
            } = await tx.query(
              "SELECT coalesce(sum((split_amounts->>($2::text))::numeric),0)::text amount FROM transactions WHERE original_id=$1 AND type='REFUND' AND deleted_at IS NULL",
              [original.id, members[i].id],
            );
            splits[members[i].id] = decimal(
              cumulativeShares[i] - satang(priorRefunds.amount),
            );
          }
        }
      }
      if (d.type === "SETTLEMENT") {
        ensure(
          w.type !== "SHARED_FUND" && w.type !== "CREDIT_CARD",
          "ชำระคืนจากบัญชีส่วนตัวเท่านั้น",
        );
        if (d.originalId) {
          const {
            rows: [payment],
          } = await tx.query(
            "SELECT * FROM transactions WHERE id=$1 AND household_id=$2 AND type='SETTLEMENT' AND original_id IS NULL AND created_by<>$3 AND deleted_at IS NULL",
            [d.originalId, a.householdId, a.id],
          );
          ensure(payment, "ไม่พบการชำระคืนที่รับเข้าบัญชีได้");
          const {
            rows: [receipts],
          } = await tx.query(
            "SELECT coalesce(sum(amount),0)::text total FROM transactions WHERE original_id=$1 AND type='SETTLEMENT' AND deleted_at IS NULL",
            [payment.id],
          );
          ensure(
            satang(receipts.total) + satang(d.amount) <= satang(payment.amount),
            "ยอดรับคืนเกินรายการที่ชำระไว้",
          );
        } else {
          const net = await this.debt(a, tx);
          ensure(
            satang(net.owedByMe) >= satang(d.amount),
            "ยอดชำระคืนเกินหนี้คงค้าง",
          );
        }
      }
      if (d.originalId)
        ensure(
          ["REFUND", "SETTLEMENT"].includes(d.type),
          "รายการประเภทนี้ไม่รับรหัสต้นทาง",
        );
      const {
        rows: [t],
      } = await tx.query(
        `INSERT INTO transactions(household_id,created_by,paid_by,type,amount,visibility,wallet_id,destination_wallet_id,category_id,merchant,description,note,transaction_date,original_id,bank_code,reference,qr_hash,image_hash,split_amounts,adjustment_direction) VALUES($1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
        [
          a.householdId,
          a.id,
          d.type,
          d.amount,
          visible,
          w.id,
          dest?.id ?? null,
          d.categoryId ?? null,
          d.merchant,
          d.description,
          d.note,
          d.transactionDate,
          d.originalId ?? null,
          d.bankCode ?? null,
          d.reference ?? null,
          d.qrHash ?? null,
          d.imageHash ?? null,
          JSON.stringify(splits),
          d.adjustmentDirection,
        ],
      );
      const entries =
        d.type === "ADJUSTMENT"
          ? [
              {
                walletId: w.id,
                amount: decimal(
                  (d.adjustmentDirection === "DECREASE" ? -1n : 1n) *
                    satang(d.amount),
                ),
              },
            ]
          : d.type === "SETTLEMENT" && d.originalId
            ? [{ walletId: w.id, amount: decimal(satang(d.amount)) }]
            : ledger(d.type, d.amount, w.id, dest?.id);
      for (const entry of entries) {
        const ew = entry.walletId === w.id ? w : dest!;
        const {
          rows: [balance],
        } = await tx.query(
          "SELECT (w.opening_balance+coalesce((SELECT sum(e.amount) FROM wallet_entries e JOIN transactions t ON t.id=e.transaction_id WHERE e.wallet_id=w.id AND t.deleted_at IS NULL),0))::text amount FROM wallets w WHERE w.id=$1",
          [ew.id],
        );
        const updated = satang(balance.amount) + satang(entry.amount);
        if (ew.type === "SHARED_FUND")
          ensure(updated >= 0n, "เงินกองกลางไม่เพียงพอ", "INSUFFICIENT_BALANCE");
        if (ew.type === "CREDIT_CARD" && ew.credit_limit)
          ensure(
            updated >= -satang(ew.credit_limit),
            "รายการนี้เกินวงเงินบัตรที่กำหนด",
            "INSUFFICIENT_BALANCE",
          );
      }
      for (const entry of entries)
        await tx.query(
          "INSERT INTO wallet_entries(transaction_id,wallet_id,amount) VALUES($1,$2,$3)",
          [t.id, entry.walletId, entry.amount],
        );
      await tx.query(
        "INSERT INTO idempotency_keys(user_id,key,fingerprint,resource_id) VALUES($1,$2,$3,$4)",
        [a.id, d.idempotencyKey, fingerprint, t.id],
      );
      await this.audit(tx, a, t.id, "CREATE_TRANSACTION", t);
      if (d.type === "SETTLEMENT")
        for (const m of members.filter((m) => m.id !== a.id))
          await this.notify(
            tx,
            m.id,
            "SETTLEMENT",
            "มีการบันทึกชำระคืน ตรวจสอบรายการร่วมกัน",
            `settlement:${t.id}`,
            "/shared",
          );
      return { id: t.id };
    };
    try {
      return existingTx ? await run(existingTx) : await this.db.atomic(run);
    } catch (e) {
      if ((e as { code?: string }).code === "23505")
        throw new AppError(
          "DUPLICATE_TRANSACTION",
          "พบข้อมูลอ้างอิงซ้ำ กรุณาตรวจสอบก่อนบันทึก",
          409,
        );
      throw e;
    }
  }
  async listTransactions(
    a: Actor,
    opts: {
      view?: string;
      from?: string;
      to?: string;
      q?: string;
      page?: number;
      trash?: boolean;
      category?: string;
      wallet?: string;
      type?: string;
      favorite?: boolean;
    } = {},
  ) {
    const values: unknown[] = [a.householdId, a.id];
    let where = scope("t", "created_by");
    const add = (fragment: string, v: unknown) => {
      values.push(v);
      where += ` AND ${fragment.replace("?", `$${values.length}`)}`;
    };
    where += opts.trash
      ? " AND t.deleted_at IS NOT NULL"
      : " AND t.deleted_at IS NULL";
    if (opts.view === "SHARED") where += " AND t.visibility='SHARED'";
    if (opts.from)
      add(
        "t.transaction_date >= ?::date AT TIME ZONE 'Asia/Bangkok'",
        opts.from,
      );
    if (opts.to)
      add(
        "t.transaction_date < (?::date+1) AT TIME ZONE 'Asia/Bangkok'",
        opts.to,
      );
    if (opts.q)
      add(
        "(t.merchant || ' ' || t.description) ILIKE ?",
        `%${opts.q.slice(0, 100)}%`,
      );
    if (opts.category) add("t.category_id=?::uuid", opts.category);
    if (opts.wallet) {
      await this.wallet(this.db, a, opts.wallet);
      values.push(opts.wallet);
      where += ` AND (t.wallet_id=$${values.length}::uuid OR t.destination_wallet_id=$${values.length}::uuid)`;
    }
    if (opts.type) add("t.type=?", opts.type);
    if (opts.favorite) where += " AND t.favorite=true";
    const count = (
      await this.db.query(
        `SELECT count(*)::int AS count FROM transactions t WHERE ${where}`,
        values,
      )
    ).rows[0].count;
    const page = Math.max(1, Math.min(Math.floor(opts.page || 1), 100000));
    const rows = (
      await this.db.query(
        `SELECT t.id,t.type,t.amount,t.adjustment_direction,t.visibility,t.merchant,t.description,t.note,t.transaction_date,t.created_by,t.paid_by,t.split_amounts,t.version,t.deleted_at,t.favorite,t.category_id,t.original_id,c.name AS category_name,CASE WHEN w.owner_id=$2 OR w.type='SHARED_FUND' THEN w.name ELSE 'บัญชีส่วนตัว' END AS wallet_name,CASE WHEN w.owner_id=$2 OR w.type='SHARED_FUND' THEN w.id ELSE NULL END AS wallet_id,CASE WHEN dw.owner_id=$2 OR dw.type='SHARED_FUND' THEN dw.id ELSE NULL END AS destination_wallet_id FROM transactions t JOIN wallets w ON w.id=t.wallet_id LEFT JOIN wallets dw ON dw.id=t.destination_wallet_id LEFT JOIN categories c ON c.id=t.category_id WHERE ${where} ORDER BY t.transaction_date DESC,t.id LIMIT 50 OFFSET ${(page - 1) * 50}`,
        values,
      )
    ).rows;
    return { rows, count, page };
  }
  async debt(a: Actor, tx: SqlClient = this.db) {
    // Net all-time debt; settlements/refunds are not expenses and persist across cycle boundaries.
    const {
      rows: [r],
    } = await tx.query(
      `SELECT coalesce(sum(CASE WHEN type IN ('EXPENSE','REFUND') THEN (CASE WHEN paid_by=$2::uuid THEN -(amount-coalesce((split_amounts->>($2::text))::numeric,0)) ELSE coalesce((split_amounts->>($2::text))::numeric,0) END)*(CASE WHEN type='REFUND' THEN -1 ELSE 1 END) WHEN type='SETTLEMENT' AND original_id IS NULL THEN CASE WHEN created_by=$2::uuid THEN -amount ELSE amount END ELSE 0 END),0)::text AS net FROM transactions WHERE household_id=$1 AND visibility='SHARED' AND deleted_at IS NULL AND (type='SETTLEMENT' OR split_amounts<>'{}'::jsonb)`,
      [a.householdId, a.id],
    );
    const net = satang(r.net);
    return {
      net: decimal(net),
      owedByMe: decimal(net > 0n ? net : 0n),
      owedToMe: decimal(net < 0n ? -net : 0n),
    };
  }
  async mutateTransaction(a: Actor, id: string, action: string, raw: Row = {}) {
    return this.db.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [t],
      } = await tx.query(
        "SELECT * FROM transactions WHERE id=$1 AND created_by=$2 AND household_id=$3 FOR UPDATE",
        [id, a.id, a.householdId],
      );
      ensure(t, "ไม่พบรายการที่แก้ไขได้", "NOT_FOUND", 404);
      ensure(
        Number(raw.version) === t.version,
        "รายการถูกแก้ไขแล้ว กรุณาโหลดใหม่",
        "CONFLICT",
        409,
      );
      if (action === "delete") {
        const {
          rows: [refund],
        } = await tx.query(
          "SELECT id FROM transactions WHERE original_id=$1 AND deleted_at IS NULL LIMIT 1",
          [id],
        );
        ensure(!refund, "กรุณาลบรายการคืนเงินที่เชื่อมโยงก่อน");
        await tx.query(
          "UPDATE transactions SET deleted_at=now(),version=version+1,updated_at=now() WHERE id=$1",
          [id],
        );
      } else if (action === "restore") {
        if (t.original_id) {
          const {
            rows: [o],
          } = await tx.query(
            "SELECT amount FROM transactions WHERE id=$1 AND deleted_at IS NULL",
            [t.original_id],
          );
          const {
            rows: [r],
          } = await tx.query(
            "SELECT coalesce(sum(amount),0)::text total FROM transactions WHERE original_id=$1 AND deleted_at IS NULL",
            [t.original_id],
          );
          ensure(
            o && satang(r.total) + satang(t.amount) <= satang(o.amount),
            "ไม่สามารถกู้คืนยอดคืนเงินนี้ได้",
          );
        }
        await tx.query(
          "UPDATE transactions SET deleted_at=NULL,version=version+1,updated_at=now() WHERE id=$1",
          [id],
        );
      } else if (action === "edit") {
        // Ledger and debt corrections use delete + replacement to retain complete history.
        ensure(
          typeof raw.merchant === "string" &&
            raw.merchant.length <= 200 &&
            typeof raw.description === "string" &&
            raw.description.length <= 500 &&
            typeof raw.note === "string" &&
            raw.note.length <= 2000,
          "รายละเอียดไม่ถูกต้อง",
        );
        await tx.query(
          "UPDATE transactions SET merchant=$2,description=$3,note=$4,version=version+1,updated_at=now() WHERE id=$1",
          [id, raw.merchant, raw.description, raw.note],
        );
      } else if (action === "favorite")
        await tx.query(
          "UPDATE transactions SET favorite=NOT favorite,version=version+1 WHERE id=$1",
          [id],
        );
      else throw new AppError("VALIDATION_ERROR", "คำสั่งไม่ถูกต้อง");
      const { rows: balances } = await tx.query(
        "SELECT w.type,w.credit_limit,(w.opening_balance+coalesce(sum(e.amount) FILTER(WHERE tr.deleted_at IS NULL),0))::text amount FROM wallets w LEFT JOIN wallet_entries e ON e.wallet_id=w.id LEFT JOIN transactions tr ON tr.id=e.transaction_id WHERE w.id=ANY($1::uuid[]) GROUP BY w.id",
        [[t.wallet_id, t.destination_wallet_id].filter(Boolean)],
      );
      for (const balance of balances) {
        if (balance.type === "SHARED_FUND")
          ensure(
            satang(balance.amount) >= 0n,
            "รายการนี้ทำให้ยอดกองกลางไม่เพียงพอ",
            "INSUFFICIENT_BALANCE",
          );
        if (balance.type === "CREDIT_CARD" && balance.credit_limit)
          ensure(
            satang(balance.amount) >= -satang(balance.credit_limit),
            "รายการนี้ทำให้เกินวงเงินบัตร",
            "INSUFFICIENT_BALANCE",
          );
      }
      await this.audit(tx, a, id, action.toUpperCase(), t);
      if (t.visibility === "SHARED" && Object.keys(t.split_amounts).length) {
        const { rows: others } = await tx.query(
          "SELECT id FROM users WHERE household_id=$1 AND id<>$2",
          [a.householdId, a.id],
        );
        for (const other of others)
          await this.notify(
            tx,
            other.id,
            "SPLIT_CHANGED",
            "รายการหารเงินถูกเปลี่ยนแปลง กรุณาตรวจสอบยอดคงค้าง",
            `change:${id}:${t.version}`,
            "/shared",
          );
      }
      return { id };
    });
  }
  async replaceTransaction(
    a: Actor,
    id: string,
    raw: unknown,
    version: number,
  ) {
    const d = transactionInput.parse(raw);
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(d))
      .digest("hex");
    return this.db.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [replay],
      } = await tx.query(
        "SELECT fingerprint,resource_id FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [a.id, d.idempotencyKey],
      );
      if (replay) {
        ensure(
          replay.fingerprint === fingerprint && replay.resource_id === id,
          "คำขอซ้ำมีข้อมูลต่างจากเดิม",
          "CONFLICT",
          409,
        );
        return { id, replayed: true };
      }
      const {
        rows: [old],
      } = await tx.query(
        "SELECT * FROM transactions WHERE id=$1 AND household_id=$2 AND created_by=$3 AND deleted_at IS NULL FOR UPDATE",
        [id, a.householdId, a.id],
      );
      ensure(old, "ไม่พบรายการที่แก้ไขได้", "NOT_FOUND", 404);
      ensure(
        old.version === version,
        "รายการถูกเปลี่ยนแปลงแล้ว กรุณาโหลดใหม่",
        "CONFLICT",
        409,
      );
      const {
        rows: [dependent],
      } = await tx.query(
        "SELECT id FROM transactions WHERE original_id=$1 AND deleted_at IS NULL LIMIT 1",
        [id],
      );
      ensure(!dependent, "กรุณายกเลิกรายการคืนเงินที่เชื่อมโยงก่อนแก้ยอด");
      await tx.query("UPDATE transactions SET deleted_at=now() WHERE id=$1", [
        id,
      ]);
      const evidence = d.imageHash
        ? {}
        : {
            imageHash: old.image_hash || undefined,
            bankCode: old.bank_code || undefined,
            reference: old.reference || undefined,
            qrHash: old.qr_hash || undefined,
          };
      const created = await this.createTransaction(
        a,
        { ...d, ...evidence },
        tx,
      );
      ensure(!created.replayed, "คำขอนี้ถูกใช้ไปแล้ว", "CONFLICT", 409);
      const {
        rows: [next],
      } = await tx.query("SELECT * FROM transactions WHERE id=$1", [
        created.id,
      ]);
      await tx.query("DELETE FROM wallet_entries WHERE transaction_id=$1", [
        id,
      ]);
      await tx.query(
        "UPDATE wallet_entries SET transaction_id=$2 WHERE transaction_id=$1",
        [next.id, id],
      );
      const columns = [
        "paid_by",
        "type",
        "amount",
        "visibility",
        "wallet_id",
        "destination_wallet_id",
        "category_id",
        "merchant",
        "description",
        "note",
        "transaction_date",
        "original_id",
        "bank_code",
        "reference",
        "qr_hash",
        "image_hash",
        "split_amounts",
        "adjustment_direction",
      ];
      // Release unique slip indexes on the temporary validated record before restoring old identity.
      await tx.query("UPDATE transactions SET deleted_at=now() WHERE id=$1", [
        next.id,
      ]);
      await tx.query(
        `UPDATE transactions SET ${columns.map((c, i) => `${c}=$${i + 2}`).join(",")},deleted_at=NULL,updated_at=now(),version=version+1 WHERE id=$1`,
        [
          id,
          ...columns.map((c) =>
            c === "split_amounts" ? JSON.stringify(next[c]) : next[c],
          ),
        ],
      );
      await tx.query(
        "UPDATE idempotency_keys SET resource_id=$2,fingerprint=$3 WHERE resource_id=$1",
        [next.id, id, fingerprint],
      );
      await tx.query(
        "UPDATE audit_logs SET resource_id=$2 WHERE resource_id=$1",
        [next.id, id],
      );
      // Temporary notification rows can only arise from settlement; retain them with generic deep links.
      await tx.query("DELETE FROM transactions WHERE id=$1", [next.id]);
      await this.audit(tx, a, id, "UPDATE_TRANSACTION", old);
      if (old.visibility === "SHARED" || next.visibility === "SHARED") {
        const { rows: others } = await tx.query(
          "SELECT id FROM users WHERE household_id=$1 AND id<>$2",
          [a.householdId, a.id],
        );
        for (const other of others)
          await this.notify(
            tx,
            other.id,
            "SPLIT_CHANGED",
            "รายการร่วมกันถูกแก้ไข กรุณาตรวจสอบยอด",
            `edit:${id}:${version}`,
            "/shared",
          );
      }
      return { id };
    });
  }
  async report(a: Actor, view: string, from: string, to: string) {
    const personal = `CASE WHEN t.visibility='PERSONAL' THEN t.amount WHEN t.split_amounts<>'{}'::jsonb THEN coalesce((t.split_amounts->>($2::text))::numeric,0) ELSE 0 END`;
    const amount = view === "SHARED" ? "t.amount" : personal;
    const visibilityClause =
      view === "SHARED" ? " AND t.visibility='SHARED'" : "";
    const args = [a.householdId, a.id, from, to];
    const where = `${scope("t", "created_by")} AND t.deleted_at IS NULL AND t.transaction_date >= $3::date AT TIME ZONE 'Asia/Bangkok' AND t.transaction_date < ($4::date+1) AT TIME ZONE 'Asia/Bangkok'${visibilityClause}`;
    const totals = (
      await this.db.query(
        `SELECT coalesce(sum(CASE WHEN t.type='INCOME' THEN ${amount} ELSE 0 END),0)::text income,coalesce(sum(CASE WHEN t.type='EXPENSE' THEN ${amount} WHEN t.type='REFUND' THEN -(${amount}) ELSE 0 END),0)::text expense FROM transactions t WHERE ${where}`,
        args,
      )
    ).rows[0];
    const categories = (
      await this.db.query(
        `SELECT t.category_id,coalesce(c.name,'ไม่ระบุหมวดหมู่') name,coalesce(c.color,'#267b67') color,sum((CASE WHEN t.type='REFUND' THEN -1 ELSE 1 END)*(${amount}))::text amount FROM transactions t LEFT JOIN categories c ON c.id=t.category_id WHERE ${where} AND t.type IN ('EXPENSE','REFUND') GROUP BY t.category_id,c.name,c.color ORDER BY sum(${amount}) DESC`,
        args,
      )
    ).rows;
    const daily = (
      await this.db.query(
        `SELECT (t.transaction_date AT TIME ZONE 'Asia/Bangkok')::date::text AS "day",coalesce(sum(CASE WHEN t.type='EXPENSE' THEN ${amount} WHEN t.type='REFUND' THEN -(${amount}) ELSE 0 END),0)::text expense,coalesce(sum(CASE WHEN t.type='INCOME' THEN ${amount} ELSE 0 END),0)::text income FROM transactions t WHERE ${where} GROUP BY "day" ORDER BY "day"`,
        args,
      )
    ).rows;
    const merchants = (
      await this.db.query(
        `SELECT t.merchant,count(*)::int count,sum(${amount})::text amount FROM transactions t WHERE ${where} AND t.type='EXPENSE' AND t.merchant<>'' GROUP BY t.merchant ORDER BY sum(${amount}) DESC LIMIT 10`,
        args,
      )
    ).rows;
    const top = (
      await this.db.query(
        `SELECT t.id,t.merchant,t.description,(${amount})::text amount,t.transaction_date FROM transactions t WHERE ${where} AND t.type='EXPENSE' ORDER BY (${amount}) DESC LIMIT 10`,
        args,
      )
    ).rows;
    const byWallet = (
      await this.db.query(
        `SELECT CASE WHEN w.owner_id=$2::uuid OR w.type='SHARED_FUND' THEN w.name ELSE 'บัญชีส่วนตัว' END name,sum((CASE WHEN t.type='REFUND' THEN -1 ELSE 1 END)*(${amount}))::text amount FROM transactions t JOIN wallets w ON w.id=t.wallet_id WHERE ${where} AND t.type IN ('EXPENSE','REFUND') GROUP BY 1 ORDER BY 2 DESC`,
        args,
      )
    ).rows;
    const netWorth = (
      await this.db.query(
        `WITH months AS (SELECT generate_series(date_trunc('month',$3::date),date_trunc('month',$4::date),interval '1 month') AS m),dates AS (SELECT least((m+interval '1 month'-interval '1 day')::date,$4::date) AS d FROM months) SELECT d::text AS "day",coalesce(sum(w.opening_balance+coalesce((SELECT sum(e.amount) FROM wallet_entries e JOIN transactions t ON t.id=e.transaction_id WHERE e.wallet_id=w.id AND t.deleted_at IS NULL AND t.transaction_date<(d+1) AT TIME ZONE 'Asia/Bangkok'),0)),0)::text balance FROM dates LEFT JOIN wallets w ON w.household_id=$1::uuid AND ${view === "SHARED" ? "w.type='SHARED_FUND'" : "w.owner_id=$2::uuid AND w.visibility='PERSONAL'"} AND w.created_at<(d+1) AT TIME ZONE 'Asia/Bangkok' GROUP BY d ORDER BY d`,
        args,
      )
    ).rows;
    return { totals, categories, daily, merchants, top, byWallet, netWorth };
  }
  async createPlan(a: Actor, raw: unknown) {
    const d = planInput.parse(raw);
    return this.db.atomic(async (tx) => {
      if (d.walletId) {
        const w = await this.wallet(tx, a, d.walletId);
        ensure(
          d.visibility !== "SHARED" || w.type === "SHARED_FUND",
          "แผนร่วมต้องใช้กระเป๋ากองกลาง",
        );
      }
      await this.category(tx, a, d.categoryId, d.visibility === "SHARED");
      const {
        rows: [p],
      } = await tx.query(
        "INSERT INTO plans(household_id,owner_id,kind,name,visibility,amount,wallet_id,category_id,start_date,end_date,frequency,icon) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *",
        [
          a.householdId,
          a.id,
          d.kind,
          d.name,
          d.visibility,
          d.amount,
          d.walletId ?? null,
          d.categoryId ?? null,
          d.startDate,
          d.endDate ?? null,
          d.frequency ?? null,
          d.icon,
        ],
      );
      await this.audit(tx, a, p.id, "CREATE_PLAN", p);
      return p;
    });
  }
  async plans(a: Actor) {
    const { rows } = await this.db.query(
      `SELECT p.*,coalesce((SELECT sum(s.amount) FROM savings_contributions s WHERE s.plan_id=p.id),0)::text saved FROM plans p WHERE ${scope("p")} ORDER BY p.created_at DESC`,
      [a.householdId, a.id],
    );
    const { rows: budgetUsage } = await this.db.query(
      `SELECT p.id,coalesce(sum((CASE WHEN t.type='EXPENSE' THEN 1 WHEN t.type='REFUND' THEN -1 ELSE 0 END)*(CASE WHEN p.visibility='SHARED' OR t.visibility='PERSONAL' THEN t.amount ELSE coalesce((t.split_amounts->>($2::text))::numeric,0) END)),0)::text spent FROM plans p LEFT JOIN transactions t ON t.household_id=p.household_id AND (t.created_by=$2::uuid OR t.visibility='SHARED') AND (p.visibility<>'SHARED' OR t.visibility='SHARED') AND t.deleted_at IS NULL AND (p.category_id IS NULL OR t.category_id=p.category_id) AND t.transaction_date>=p.start_date::date AT TIME ZONE 'Asia/Bangkok' AND t.transaction_date<(coalesce(p.end_date,$3)::date+1) AT TIME ZONE 'Asia/Bangkok' WHERE ${scope("p")} AND p.kind='BUDGET' GROUP BY p.id`,
      [a.householdId, a.id, bangkokDate()],
    );
    const { rows: allOccurrences } = await this.db.query(
      "SELECT plan_id,due_date,status FROM recurring_occurrences WHERE plan_id=ANY($1::uuid[])",
      [rows.filter((p) => p.kind === "RECURRING").map((p) => p.id)],
    );
    for (const p of rows) {
      if (p.kind === "BUDGET") {
        p.spent = budgetUsage.find((b) => b.id === p.id)?.spent || "0";
      }
      if (p.kind === "RECURRING") {
        const done = allOccurrences.filter((o) => o.plan_id === p.id);
        p.occurrences = done;
        const today = bangkokDate();
        const candidates = occurrences(p.start_date, p.frequency, today, 2000);
        p.next_due =
          candidates.find((d) => !done.some((o) => o.due_date === d)) ||
          nextDue(p.start_date, p.frequency, candidates.length);
      }
    }
    return rows;
  }
  async contributeSaving(a: Actor, id: string, amount: string, key: string) {
    const n = satang(amount);
    ensure(n !== 0n, "กรุณาระบุยอดจัดสรรหรือยอดถอน");
    return this.db.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [p],
      } = await tx.query(
        `SELECT * FROM plans p WHERE p.id=$3 AND ${scope("p")} AND kind='SAVING' AND NOT archived FOR UPDATE`,
        [a.householdId, a.id, id],
      );
      ensure(p, "ไม่พบเป้าหมาย", "NOT_FOUND", 404);
      const prior = await tx.query(
        "SELECT id,fingerprint FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [a.id, key],
      );
      if (prior.rows.length) {
        ensure(
          prior.rows[0].fingerprint === `${id}:${amount}`,
          "คำขอซ้ำมีข้อมูลต่างจากเดิม",
          "CONFLICT",
          409,
        );
        return { id };
      }
      const {
        rows: [r],
      } = await tx.query(
        "SELECT coalesce(sum(amount),0)::text saved FROM savings_contributions WHERE plan_id=$1",
        [id],
      );
      ensure(satang(r.saved) + n >= 0n, "ยอดถอนเกินเงินจัดสรร");
      await tx.query(
        "INSERT INTO savings_contributions(plan_id,user_id,amount) VALUES($1,$2,$3)",
        [id, a.id, decimal(n)],
      );
      await tx.query(
        "INSERT INTO idempotency_keys(user_id,key,fingerprint,resource_id) VALUES($1,$2,$3,$4)",
        [a.id, key, `${id}:${amount}`, id],
      );
      await this.audit(tx, a, id, "SAVINGS_ALLOCATION", { amount });
      if (
        satang(r.saved) < satang(p.amount) &&
        satang(r.saved) + n >= satang(p.amount)
      )
        await this.notify(
          tx,
          a.id,
          "GOAL_REACHED",
          "เป้าหมายการออมของคุณสำเร็จแล้ว",
          `goal:${id}`,
          "/savings",
        );
      return { id };
    });
  }
  async confirmRecurring(
    a: Actor,
    id: string,
    date: string,
    raw: unknown,
    skip = false,
  ) {
    return this.db.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [p],
      } = await tx.query(
        "SELECT * FROM plans WHERE id=$1 AND owner_id=$2 AND household_id=$3 AND kind='RECURRING' AND NOT paused AND NOT archived FOR UPDATE",
        [id, a.id, a.householdId],
      );
      ensure(p, "ไม่พบรายการประจำที่ยืนยันได้", "NOT_FOUND", 404);
      ensure(
        occurrences(p.start_date, p.frequency, date, 2000).includes(date) &&
          (!p.end_date || date <= p.end_date),
        "วันที่ไม่ตรงรอบค่าใช้จ่าย",
      );
      const {
        rows: [old],
      } = await tx.query(
        "SELECT * FROM recurring_occurrences WHERE plan_id=$1 AND due_date=$2",
        [id, date],
      );
      if (old) return old;
      const t = skip
        ? null
        : await this.createTransaction(
            a,
            {
              ...(raw as Row),
              type: "EXPENSE",
              visibility: p.visibility,
              description: p.name,
            },
            tx,
          );
      const {
        rows: [o],
      } = await tx.query(
        "INSERT INTO recurring_occurrences(plan_id,due_date,status,transaction_id) VALUES($1,$2,$3,$4) RETURNING *",
        [id, date, skip ? "SKIPPED" : "PAID", t?.id ?? null],
      );
      return o;
    });
  }
}
