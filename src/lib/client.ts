export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/finance/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error?.message || "ไม่สามารถดำเนินการได้");
  return result.data;
}
export const baht = (v: string | number) =>
  new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2,
  }).format(Number(v));
export const dateLabel = (v: string) =>
  new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "2-digit",
  }).format(new Date(v));
export const typeLabels: Record<string, string> = {
  INCOME: "รายรับ",
  EXPENSE: "รายจ่าย",
  TRANSFER: "โอนระหว่างบัญชี",
  CONTRIBUTION: "สมทบกองกลาง",
  FUND_WITHDRAWAL: "ถอนจากกองกลาง",
  SETTLEMENT: "ชำระคืน",
  REFUND: "คืนเงิน",
  ADJUSTMENT: "ปรับยอด",
  CREDIT_CARD_PAYMENT: "ชำระบัตรเครดิต",
};
export const auditLabels: Record<string, string> = {
  CREATE_WALLET: "สร้างกระเป๋า",
  CREATE_TRANSACTION: "เพิ่มรายการ",
  UPDATE_TRANSACTION: "แก้ไขรายการ",
  DELETE: "ย้ายไปถังขยะ",
  RESTORE: "กู้คืน",
  EDIT: "แก้ไขรายละเอียด",
  FAVORITE: "เปลี่ยนรายการโปรด",
  RECONCILE: "ปรับยอดให้ตรง",
  SAVINGS_ALLOCATION: "จัดสรรเงินออม",
  CREATE_PLAN: "สร้างแผน",
  PROFILE_UPDATE: "แก้ไขโปรไฟล์",
};
