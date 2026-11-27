import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import type { Database, SqlClient } from "@/db";
import { FinanceService, type Actor } from "@/modules/finance/service";
import { authorizedAttachment } from "@/modules/finance/evidence";
const pg = new PGlite();
const client: SqlClient = {
  async query(text, values) {
    return pg.query<any>(text, values);
  },
};
const db: Database = {
  ...client,
  async atomic(fn) {
    return pg.transaction(async (tx) =>
      fn({
        async query(text, values) {
          return tx.query(text, values);
        },
      }),
    );
  },
};
const service = new FinanceService(db);
let a: Actor, b: Actor;
let wa: string, wb: string, fund: string, cc: string;
function input(
  type = "EXPENSE",
  amount = "100.00",
  extra: Record<string, unknown> = {},
) {
  return {
    type,
    amount,
    walletId: wa,
    transactionDate: "2026-11-27T05:00:00Z",
    idempotencyKey: crypto.randomUUID(),
    ...extra,
  };
}
beforeAll(async () => {
  for (const file of (await readdir("src/db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await pg.exec(await readFile(`src/db/migrations/${file}`, "utf8"));
  const h = (
    await pg.query<{ id: string }>(
      "INSERT INTO households DEFAULT VALUES RETURNING id",
    )
  ).rows[0].id;
  const user = async (slot: number) => {
    const {
      rows: [u],
    } = await pg.query<any>(
      "INSERT INTO users(google_id,email,name,household_id,slot) VALUES($1,$2,$3,$4,$5) RETURNING id",
      [`g${slot}`, `${slot}@test.local`, `User ${slot}`, h, slot],
    );
    return {
      id: u.id,
      householdId: h,
      email: `${slot}@test.local`,
      name: `User ${slot}`,
    };
  };
  a = await user(0);
  b = await user(1);
  wa = (
    await service.createWallet(a, {
      name: "A bank",
      type: "BANK_ACCOUNT",
      openingBalance: "10000",
    })
  ).id;
  wb = (
    await service.createWallet(b, {
      name: "B private",
      type: "BANK_ACCOUNT",
      openingBalance: "9000",
    })
  ).id;
  fund = (
    await service.createWallet(a, { name: "Our fund", type: "SHARED_FUND" })
  ).id;
  cc = (await service.createWallet(a, { name: "A card", type: "CREDIT_CARD" }))
    .id;
});
afterAll(() => pg.close());
describe("real PostgreSQL ledger and permissions", () => {
  it("authorizes original and shared redacted evidence separately", async () => {
    const t = await service.createTransaction(
      a,
      input("EXPENSE", "1", { visibility: "SHARED" }),
    );
    const {
      rows: [privateFile],
    } = await pg.query<any>(
      "INSERT INTO attachments(transaction_id,uploaded_by,storage_path,original_filename,content_type,file_size,sha256) VALUES($1,$2,'test-private-path','test.jpg','image/jpeg',100,$3) RETURNING id",
      [t.id, a.id, "b".repeat(64)],
    );
    expect((await authorizedAttachment(db, a, privateFile.id)).id).toBe(
      privateFile.id,
    );
    await expect(
      authorizedAttachment(db, b, privateFile.id),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const {
      rows: [sharedFile],
    } = await pg.query<any>(
      "INSERT INTO attachments(transaction_id,uploaded_by,storage_path,original_filename,content_type,file_size,sha256,shared) VALUES($1,$2,'test-shared-path','redacted.jpg','image/jpeg',100,$3,true) RETURNING id",
      [t.id, a.id, "c".repeat(64)],
    );
    expect((await authorizedAttachment(db, b, sharedFile.id)).id).toBe(
      sharedFile.id,
    );
    await service.mutateTransaction(a, t.id, "delete", { version: 1 });
    await expect(
      authorizedAttachment(db, b, sharedFile.id),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("isolates private wallets and rejects spoofed wallet ids", async () => {
    expect((await service.wallets(a)).some((w) => w.id === wb)).toBe(false);
    await expect(
      service.createTransaction(a, input("EXPENSE", "100", { walletId: wb })),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("writes financial transaction and ledger atomically", async () => {
    const t = await service.createTransaction(a, input());
    const { rows } = await pg.query<any>(
      "SELECT * FROM wallet_entries WHERE transaction_id=$1",
      [t.id],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].amount).toBe("-100.00");
  });
  it("replays identical request and rejects conflicting payload", async () => {
    const d = input();
    const t = await service.createTransaction(a, d);
    expect(await service.createTransaction(a, d)).toMatchObject({
      id: t.id,
      replayed: true,
    });
    await expect(
      service.createTransaction(a, { ...d, amount: "200" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("rejects duplicate evidence without leaking private details", async () => {
    await service.createTransaction(
      a,
      input("EXPENSE", "10", { imageHash: "a".repeat(64) }),
    );
    await expect(
      service.createTransaction(
        b,
        input("EXPENSE", "10", { walletId: wb, imageHash: "a".repeat(64) }),
      ),
    ).rejects.toMatchObject({ code: "DUPLICATE_TRANSACTION" });
  });
  it("does not expose a partner's private transaction", async () => {
    const privateT = await service.createTransaction(
      b,
      input("INCOME", "500000", { walletId: wb, merchant: "secret" }),
    );
    const rows = (await service.listTransactions(a)).rows;
    expect(rows.some((t) => t.id === privateT.id)).toBe(false);
    const r = await service.report(a, "PERSONAL", "2026-11-01", "2026-11-30");
    expect(r.totals.income).toBe("0");
  });
  it("rolls back a transaction if a ledger insert fails", async () => {
    const before = (
      await pg.query<any>("SELECT count(*)::int n FROM transactions")
    ).rows[0].n;
    await expect(
      db.atomic(async (tx) => {
        await service.createTransaction(a, input(), tx);
        await tx.query(
          "INSERT INTO wallet_entries(transaction_id,wallet_id,amount) VALUES($1,$2,'1')",
          [crypto.randomUUID(), wa],
        );
      }),
    ).rejects.toThrow();
    expect(
      (await pg.query<any>("SELECT count(*)::int n FROM transactions")).rows[0]
        .n,
    ).toBe(before);
  });
  it("transfers two equal opposite ledger entries", async () => {
    const w2 = (await service.createWallet(a, { name: "Cash", type: "CASH" }))
      .id;
    const t = await service.createTransaction(
      a,
      input("TRANSFER", "400", { destinationWalletId: w2 }),
    );
    const {
      rows: [r],
    } = await pg.query<any>(
      "SELECT sum(amount)::text total,count(*)::int count FROM wallet_entries WHERE transaction_id=$1",
      [t.id],
    );
    expect(r.count).toBe(2);
    expect(r.total).toBe("0.00");
  });
  it("contribution is not an expense and hides private source wallet", async () => {
    const t = await service.createTransaction(
      a,
      input("CONTRIBUTION", "1000", { destinationWalletId: fund }),
    );
    const shared = (
      await service.listTransactions(b, { view: "SHARED" })
    ).rows.find((x) => x.id === t.id)!;
    expect(shared.wallet_id).toBeNull();
    expect(shared.wallet_name).toBe("บัญชีส่วนตัว");
    expect((await service.wallets(b)).find((w) => w.id === fund)?.balance).toBe(
      "1000.00",
    );
  });
  it("fund spending creates no split debt", async () => {
    await service.createTransaction(
      a,
      input("EXPENSE", "100", { walletId: fund }),
    );
    expect((await service.debt(b)).net).toBe("0.00");
  });
  it("60/40 split and partial settlement are exact", async () => {
    const t = await service.createTransaction(
      a,
      input("EXPENSE", "1000", {
        visibility: "SHARED",
        splitWeights: [60, 40],
      }),
    );
    expect((await service.debt(b)).owedByMe).toBe("400.00");
    await service.createTransaction(
      b,
      input("SETTLEMENT", "200", { walletId: wb }),
    );
    expect((await service.debt(b)).owedByMe).toBe("200.00");
    await expect(
      service.mutateTransaction(b, t.id, "delete", { version: 1 }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("deleting a settled shared expense preserves overpayment history", async () => {
    const t = (await service.listTransactions(a, { view: "SHARED" })).rows.find(
      (t) => t.type === "EXPENSE" && t.amount === "1000.00",
    )!;
    await service.mutateTransaction(a, t.id, "delete", { version: 1 });
    expect((await service.debt(b)).owedToMe).toBe("200.00");
    await service.mutateTransaction(a, t.id, "restore", { version: 2 });
    expect((await service.debt(b)).owedByMe).toBe("200.00");
  });
  it("credit expense increases liability; card payment is not expense", async () => {
    await service.createTransaction(
      a,
      input("EXPENSE", "300", { walletId: cc }),
    );
    expect((await service.wallets(a)).find((w) => w.id === cc)?.balance).toBe(
      "-300.00",
    );
    await service.createTransaction(
      a,
      input("CREDIT_CARD_PAYMENT", "300", { destinationWalletId: cc }),
    );
    expect((await service.wallets(a)).find((w) => w.id === cc)?.balance).toBe(
      "0.00",
    );
  });
  it("enforces refund ceiling and original linkage", async () => {
    const t = await service.createTransaction(a, input("EXPENSE", "80"));
    await service.createTransaction(
      a,
      input("REFUND", "50", { originalId: t.id }),
    );
    await expect(
      service.createTransaction(a, input("REFUND", "31", { originalId: t.id })),
    ).rejects.toThrow("ยอดคืนเงินเกิน");
  });
  it("excludes soft-deleted entries and restores exactly once", async () => {
    const prior = (await service.wallets(a)).find((w) => w.id === wa)!.balance;
    const t = await service.createTransaction(a, input("EXPENSE", "9.99"));
    await service.mutateTransaction(a, t.id, "delete", { version: 1 });
    expect((await service.wallets(a)).find((w) => w.id === wa)!.balance).toBe(
      prior,
    );
    await service.mutateTransaction(a, t.id, "restore", { version: 2 });
    await expect(
      service.mutateTransaction(a, t.id, "restore", { version: 2 }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("savings allocations are not ledger debits", async () => {
    const p = await service.createPlan(a, {
      kind: "SAVING",
      name: "Trip",
      amount: "1000",
      startDate: "2026-11-01",
    });
    const before = (await service.wallets(a)).find((w) => w.id === wa)!.balance;
    const key = crypto.randomUUID();
    await service.contributeSaving(a, p.id, "100", key);
    await service.contributeSaving(a, p.id, "100", key);
    expect((await service.plans(a)).find((x) => x.id === p.id)?.saved).toBe(
      "100.00",
    );
    expect((await service.wallets(a)).find((w) => w.id === wa)!.balance).toBe(
      before,
    );
    await expect(
      service.contributeSaving(a, p.id, "-101", crypto.randomUUID()),
    ).rejects.toThrow();
  });
  it("confirms recurring payment once and requires creator", async () => {
    const p = await service.createPlan(a, {
      kind: "RECURRING",
      name: "Rent",
      amount: "100",
      startDate: "2026-11-01",
      frequency: "MONTHLY",
      walletId: wa,
    });
    const raw = input();
    const one = await service.confirmRecurring(a, p.id, "2026-11-01", raw);
    const two = await service.confirmRecurring(a, p.id, "2026-11-01", input());
    expect(two.id).toBe(one.id);
    await expect(
      service.confirmRecurring(
        b,
        p.id,
        "2026-12-01",
        input("EXPENSE", "100", { walletId: wb }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("deduplicates notifications and outbox atomically", async () => {
    await db.atomic((tx) =>
      service.notify(tx, a.id, "TEST", "test", "unique-notice"),
    );
    await db.atomic((tx) =>
      service.notify(tx, a.id, "TEST", "test", "unique-notice"),
    );
    expect(
      (
        await pg.query<any>(
          "SELECT id FROM notifications WHERE dedupe_key='unique-notice'",
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("replaces financial amounts atomically while keeping original identity", async () => {
    const t = await service.createTransaction(
      a,
      input("EXPENSE", "20", { visibility: "SHARED" }),
    );
    await service.replaceTransaction(
      a,
      t.id,
      input("EXPENSE", "30", { visibility: "SHARED" }),
      1,
    );
    const {
      rows: [updated],
    } = await pg.query<any>("SELECT * FROM transactions WHERE id=$1", [t.id]);
    expect(updated.amount).toBe("30.00");
    expect(updated.version).toBe(2);
    const {
      rows: [entry],
    } = await pg.query<any>(
      "SELECT amount FROM wallet_entries WHERE transaction_id=$1",
      [t.id],
    );
    expect(entry.amount).toBe("-30.00");
  });
  it("rolls back a failed financial replacement", async () => {
    const t = await service.createTransaction(a, input("EXPENSE", "22"));
    await expect(
      service.replaceTransaction(
        a,
        t.id,
        input("EXPENSE", "33", { walletId: wb }),
        1,
      ),
    ).rejects.toThrow();
    const {
      rows: [r],
    } = await pg.query<any>(
      "SELECT amount,deleted_at FROM transactions WHERE id=$1",
      [t.id],
    );
    expect(r.amount).toBe("22.00");
    expect(r.deleted_at).toBeNull();
  });
  it("receiving a settlement does not alter debt a second time", async () => {
    const {
      rows: [payment],
    } = await pg.query<any>(
      "SELECT id,amount FROM transactions WHERE type='SETTLEMENT' AND created_by=$1 AND original_id IS NULL LIMIT 1",
      [b.id],
    );
    const before = await service.debt(a);
    const receipt = await service.createTransaction(
      a,
      input("SETTLEMENT", payment.amount, { originalId: payment.id }),
    );
    expect(await service.debt(a)).toEqual(before);
    expect(
      (
        await pg.query<any>(
          "SELECT amount FROM wallet_entries WHERE transaction_id=$1",
          [receipt.id],
        )
      ).rows[0].amount,
    ).toBe(payment.amount);
    await expect(
      service.createTransaction(
        a,
        input("SETTLEMENT", "1", { originalId: payment.id }),
      ),
    ).rejects.toThrow("ยอดรับคืนเกิน");
  });
  it("budget includes only personal responsibility on shared expenses", async () => {
    const p = await service.createPlan(b, {
      kind: "BUDGET",
      name: "All",
      amount: "10000",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
    const report = await service.report(
      b,
      "PERSONAL",
      "2026-11-01",
      "2026-11-30",
    );
    const plan = (await service.plans(b)).find((p1) => p1.id === p.id);
    expect(plan?.spent).toBe(report.totals.expense);
    expect(Number(plan?.spent)).toBeLessThan(1000);
  });
  it("two concurrent submissions produce one transaction", async () => {
    const d = input("EXPENSE", "1.01");
    const [one, two] = await Promise.all([
      service.createTransaction(a, d),
      service.createTransaction(a, d),
    ]);
    expect(two.id).toBe(one.id);
    expect(
      (
        await pg.query<any>(
          "SELECT id FROM wallet_entries WHERE transaction_id=$1",
          [one.id],
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("reconciles decreases through audited ledger and replays identical requests", async () => {
    const key = crypto.randomUUID();
    const first = await service.reconcileWallet(
      a,
      wa,
      "1234.56",
      "ตรวจยอดบัญชี",
      key,
    );
    expect((await service.wallets(a)).find((w) => w.id === wa)?.balance).toBe(
      "1234.56",
    );
    expect(
      await service.reconcileWallet(a, wa, "1234.56", "ตรวจยอดบัญชี", key),
    ).toMatchObject({ id: first.id, replayed: true });
    await expect(
      service.reconcileWallet(a, wa, "2000", "ตรวจยอดบัญชี", key),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(
      (
        await pg.query<any>(
          "SELECT amount FROM wallet_entries WHERE transaction_id=$1",
          [first.id],
        )
      ).rows[0].amount.startsWith("-"),
    ).toBe(true);
  });
  it("enforces fund balance without partial ledger posting", async () => {
    await expect(
      service.createTransaction(
        a,
        input("EXPENSE", "999999", { walletId: fund }),
      ),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_BALANCE" });
  });
  it("retains exact split responsibility across many partial refunds", async () => {
    const t = await service.createTransaction(
      a,
      input("EXPENSE", "0.03", {
        visibility: "SHARED",
        splitAmounts: ["0.01", "0.02"],
      }),
    );
    for (let i = 0; i < 3; i++)
      await service.createTransaction(
        a,
        input("REFUND", "0.01", { originalId: t.id, visibility: "SHARED" }),
      );
    const {
      rows: [r],
    } = await pg.query<any>(
      "SELECT sum((split_amounts->>$2)::numeric)::text total FROM transactions WHERE original_id=$1",
      [t.id, b.id],
    );
    expect(r.total).toBe("0.02");
  });
  it("replays a financial replacement with its original request version", async () => {
    const t = await service.createTransaction(a, input("EXPENSE", "10"));
    const d = input("EXPENSE", "11");
    await service.replaceTransaction(a, t.id, d, 1);
    expect(await service.replaceTransaction(a, t.id, d, 1)).toMatchObject({
      id: t.id,
      replayed: true,
    });
  });
  it("enforces an explicit credit limit atomically", async () => {
    const card = (
      await service.createWallet(a, {
        name: "Limited",
        type: "CREDIT_CARD",
        creditLimit: "100",
      })
    ).id;
    await expect(
      service.createTransaction(
        a,
        input("EXPENSE", "100.01", { walletId: card }),
      ),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_BALANCE" });
    expect((await service.wallets(a)).find((w) => w.id === card)?.balance).toBe(
      "0.00",
    );
    await service.createTransaction(
      a,
      input("EXPENSE", "100", { walletId: card }),
    );
  });
  it("cannot delete a contribution if the fund has already spent it", async () => {
    const {
      rows: [contribution],
    } = await pg.query<any>(
      "SELECT id,version FROM transactions WHERE type='CONTRIBUTION' AND destination_wallet_id=$1 AND deleted_at IS NULL LIMIT 1",
      [fund],
    );
    await expect(
      service.mutateTransaction(a, contribution.id, "delete", {
        version: contribution.version,
      }),
    ).rejects.toMatchObject({ code: "INSUFFICIENT_BALANCE" });
  });
});
