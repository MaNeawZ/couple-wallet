import { bankRules, genericRules, fieldPattern } from "./bank-rules";
export type SlipResult = {
  bankCode?: string;
  amount?: string;
  date?: string;
  reference?: string;
  sender?: string;
  recipient?: string;
  qrPayload?: string;
  text: string;
  confidence: number;
};
export function parseSlip(
  text: string,
  confidence = 0,
  qrPayload?: string,
): SlipResult {
  const clean = text.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50));
  const rules =
    bankRules.find((rule) => rule.detect.test(clean)) || genericRules;
  const bankCode = rules.code === "GENERIC" ? undefined : rules.code;
  const amountMatch =
    clean.match(fieldPattern(rules.amountLabels, "([\\d,]+\\.\\d{2})")) ||
    clean.match(/(?:฿|THB)\s*([\d,]+\.\d{2})/i);
  const amount = amountMatch?.[1].replaceAll(",", "");
  const numericDate = clean.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  const thaiDate = clean.match(
    /(\d{1,2})\s*(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)\s*(\d{4})/,
  );
  let date: string | undefined;
  const time = clean.match(/(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (numericDate || thaiDate) {
    const m = numericDate || thaiDate!;
    let year = Number(m[3]);
    if (year > 2400) year -= 543;
    const month = numericDate
      ? Number(m[2])
      : [
          "มค",
          "กพ",
          "มีค",
          "เมย",
          "พค",
          "มิย",
          "กค",
          "สค",
          "กย",
          "ตค",
          "พย",
          "ธค",
        ].indexOf(m[2].replaceAll(".", "")) + 1;
    const day = Number(m[1]);
    if (
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= new Date(Date.UTC(year, month, 0)).getUTCDate() &&
      (!time ||
        (Number(time[1]) < 24 &&
          Number(time[2]) < 60 &&
          Number(time[3] || 0) < 60))
    )
      date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${time ? `${time[1]}:${time[2]}:${time[3] || "00"}` : "00:00:00"}+07:00`;
  }
  const reference = clean.match(
    fieldPattern(rules.referenceLabels, "([A-Za-z0-9-]{6,100})"),
  )?.[1];
  const sender = clean.match(
    fieldPattern(rules.senderLabels, "([^\\n]{2,100})"),
  )?.[1];
  const recipient = clean.match(
    fieldPattern(rules.recipientLabels, "([^\\n]{2,100})"),
  )?.[1];
  return {
    bankCode,
    amount,
    date,
    reference,
    sender,
    recipient,
    qrPayload,
    text,
    confidence,
  };
}
