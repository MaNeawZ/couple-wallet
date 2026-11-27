import { describe, it, expect } from "vitest";
import {
  satang,
  decimal,
  split,
  ledger,
  cycle,
  nextDue,
  csvCell,
  bangkokDate,
} from "@/lib/domain";
import { parseSlip } from "@/modules/ocr/parser";
import { quiet } from "@/modules/notifications/dispatch";
describe("exact money", () => {
  it("does not lose satang", () => {
    expect(decimal(satang("0.10") + satang("0.20"))).toBe("0.30");
    expect(decimal(satang("999999999999999.99"))).toBe("999999999999999.99");
    expect(decimal(-1n)).toBe("-0.01");
  });
  it.each(["1.001", "NaN", "1e6", "Infinity", ""])(
    "rejects malformed %s",
    (v) => expect(() => satang(v)).toThrow(),
  );
  it("splits deterministically and preserves total", () => {
    expect(split(100001n, [60, 40])).toEqual([60000n, 40001n]);
    expect(split(1n, [50, 50])).toEqual([0n, 1n]);
    expect(split(100n, [0, 100])).toEqual([0n, 100n]);
  });
  it.each([
    "TRANSFER",
    "CONTRIBUTION",
    "FUND_WITHDRAWAL",
    "CREDIT_CARD_PAYMENT",
  ])("balances two legs for %s", (type) => {
    const entries = ledger(type, "120.01", "a", "b");
    expect(entries.reduce((s, e) => s + satang(e.amount), 0n)).toBe(0n);
  });
  it.each([
    ["INCOME", "12.00"],
    ["EXPENSE", "-12.00"],
    ["REFUND", "12.00"],
    ["SETTLEMENT", "-12.00"],
    ["ADJUSTMENT", "12.00"],
  ])("ledger %s", (type, amount) =>
    expect(ledger(type, "12.00", "a")[0].amount).toBe(amount),
  );
  it("rejects zero amounts and same-wallet transfers", () => {
    expect(() => ledger("EXPENSE", "0", "a")).toThrow();
    expect(() => ledger("TRANSFER", "1", "a", "a")).toThrow();
  });
});
describe("Bangkok cycles and calendar", () => {
  it("uses Bangkok day", () =>
    expect(bangkokDate(new Date("2024-01-01T18:00:00Z"))).toBe("2024-01-02"));
  it("supports 25th start", () =>
    expect(cycle("2024-06-10", 25)).toEqual({
      start: "2024-05-25",
      end: "2024-06-24",
      endExclusive: "2024-06-25",
    }));
  it.each([29, 30, 31])("clamps February in a leap year: %d", (day) => {
    expect(cycle("2024-02-29", day).start).toBe("2024-02-29");
    expect(cycle("2023-02-28", day).start).toBe("2023-02-28");
  });
  it("does not drift after short February", () => {
    expect(nextDue("2024-01-31", "MONTHLY", 1)).toBe("2024-02-29");
    expect(nextDue("2024-01-31", "MONTHLY", 2)).toBe("2024-03-31");
    expect(nextDue("2024-02-29", "YEARLY")).toBe("2025-02-28");
  });
});
describe("OCR normalization and exports", () => {
  it.each([
    ["KBANK", "กสิกรไทย", "จำนวนเงินที่โอน"],
    ["SCB", "ไทยพาณิชย์", "จำนวนเงิน"],
    ["KTB", "กรุงไทย", "ยอดโอน"],
    ["BBL", "Bangkok Bank", "Amount"],
    ["BAY", "กรุงศรี", "จำนวนเงินโอน"],
    ["TTB", "ttb", "จำนวนเงิน"],
    ["GSB", "ออมสิน", "จำนวนเงิน"],
  ])("selects label rules for %s", (bank, label, amountLabel) => {
    const result = parseSlip(`${label}\n${amountLabel} 1,234.56`);
    expect(result.bankCode).toBe(bank);
    expect(result.amount).toBe("1234.56");
  });
  it("does not emit an impossible slip time", () =>
    expect(parseSlip("27/11/2569 29:99").date).toBeUndefined());
  it("parses Thai digits, Buddhist year and bank reference", () => {
    const r = parseSlip(
      "ธนาคารกสิกรไทย\nจำนวนเงิน ๑,๒๐๐.๕๐\nวันที่ ๒๗/๑๑/๒๕๖๙ ๑๒:๓๔\nเลขที่รายการ ABC123456",
      90,
    );
    expect(r.bankCode).toBe("KBANK");
    expect(r.amount).toBe("1200.50");
    expect(r.date).toBe("2026-11-27T12:34:00+07:00");
    expect(r.reference).toBe("ABC123456");
  });
  it("does not invent QR values", () => {
    const r = parseSlip("unreadable", 12, "qr-with-no-amount");
    expect(r.amount).toBeUndefined();
    expect(r.qrPayload).toBe("qr-with-no-amount");
  });
  it("neutralizes spreadsheet formulas", () => {
    expect(csvCell("=1+1")).toBe('"\'=1+1"');
    expect(csvCell('a"b')).toBe('"a""b"');
  });
  it("supports overnight quiet hours", () => {
    expect(quiet(23, 22, 7)).toBe(true);
    expect(quiet(6, 22, 7)).toBe(true);
    expect(quiet(12, 22, 7)).toBe(false);
  });
});
