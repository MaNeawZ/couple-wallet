export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function ensure(
  condition: unknown,
  message: string,
  code = "VALIDATION_ERROR",
  status = 400,
): asserts condition {
  if (!condition) throw new AppError(code, message, status);
}
export function satang(value: string): bigint {
  ensure(
    /^-?\d{1,16}(\.\d{1,2})?$/.test(value),
    "จำนวนเงินต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง",
  );
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  return (
    (negative ? -1n : 1n) *
    (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0")))
  );
}
export function decimal(value: bigint): string {
  const v = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${v / 100n}.${String(v % 100n).padStart(2, "0")}`;
}
export function split(total: bigint, weights: number[]): bigint[] {
  ensure(
    total > 0n &&
      weights.length === 2 &&
      weights.every((w) => Number.isInteger(w) && w >= 0) &&
      weights.reduce((a, b) => a + b, 0) > 0,
    "สัดส่วนการหารไม่ถูกต้อง",
  );
  const sum = BigInt(weights[0] + weights[1]);
  const a = (total * BigInt(weights[0])) / sum;
  // A receives floor; B receives the remaining satang deterministically.
  return [a, total - a];
}
export function bangkokDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
function dateAt(year: number, month: number, day: number) {
  const max = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, max)));
}
export function cycle(date: string, startDay: number) {
  ensure(
    Number.isInteger(startDay) && startDay >= 1 && startDay <= 31,
    "วันเริ่มรอบต้องอยู่ระหว่าง 1–31",
  );
  const d = new Date(date + "T00:00:00Z");
  ensure(!isNaN(+d), "วันที่ไม่ถูกต้อง");
  let start = dateAt(d.getUTCFullYear(), d.getUTCMonth(), startDay);
  if (d < start)
    start = dateAt(d.getUTCFullYear(), d.getUTCMonth() - 1, startDay);
  const endExclusive = dateAt(
    start.getUTCFullYear(),
    start.getUTCMonth() + 1,
    startDay,
  );
  return {
    start: start.toISOString().slice(0, 10),
    endExclusive: endExclusive.toISOString().slice(0, 10),
    end: new Date(+endExclusive - 86400000).toISOString().slice(0, 10),
  };
}
export function nextDue(start: string, frequency: string, ordinal = 1): string {
  const d = new Date(start + "T00:00:00Z");
  if (frequency === "MONTHLY")
    return dateAt(d.getUTCFullYear(), d.getUTCMonth() + ordinal, d.getUTCDate())
      .toISOString()
      .slice(0, 10);
  if (frequency === "YEARLY")
    return dateAt(d.getUTCFullYear() + ordinal, d.getUTCMonth(), d.getUTCDate())
      .toISOString()
      .slice(0, 10);
  d.setUTCDate(d.getUTCDate() + ordinal * (frequency === "WEEKLY" ? 7 : 1));
  return d.toISOString().slice(0, 10);
}
export function occurrences(
  start: string,
  frequency: string,
  through: string,
  limit = 400,
) {
  const dates: string[] = [];
  for (let i = 0; i < limit; i++) {
    const date = nextDue(start, frequency, i);
    if (date > through) break;
    dates.push(date);
  }
  return dates;
}
export type Entry = { walletId: string; amount: string };
export function ledger(
  type: string,
  amount: string,
  walletId: string,
  destination?: string,
): Entry[] {
  const n = satang(amount);
  ensure(n > 0n, "จำนวนเงินต้องมากกว่า 0");
  if (
    [
      "TRANSFER",
      "CONTRIBUTION",
      "FUND_WITHDRAWAL",
      "CREDIT_CARD_PAYMENT",
    ].includes(type)
  ) {
    ensure(
      destination && destination !== walletId,
      "ต้องเลือกกระเป๋าปลายทางที่ต่างจากต้นทาง",
    );
    return [
      { walletId, amount: decimal(-n) },
      { walletId: destination, amount: decimal(n) },
    ];
  }
  ensure(
    ["EXPENSE", "INCOME", "REFUND", "ADJUSTMENT", "SETTLEMENT"].includes(type),
    "ประเภทรายการไม่ถูกต้อง",
  );
  return [
    {
      walletId,
      amount: decimal(
        ["INCOME", "REFUND", "ADJUSTMENT"].includes(type) ? n : -n,
      ),
    },
  ];
}
export function csvCell(value: unknown): string {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
