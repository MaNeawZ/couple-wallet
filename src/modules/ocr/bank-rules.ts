export interface BankSlipRules {
  code: string;
  detect: RegExp;
  amountLabels: string[];
  referenceLabels: string[];
  senderLabels: string[];
  recipientLabels: string[];
}
const base = {
  amountLabels: ["จำนวนเงิน", "ยอดเงิน", "amount", "total"],
  referenceLabels: [
    "เลขที่รายการ",
    "รหัสอ้างอิง",
    "เลขอ้างอิง",
    "reference",
    "ref\\.?",
  ],
  senderLabels: ["ผู้โอน", "จาก", "sender"],
  recipientLabels: ["ผู้รับ", "ไปยัง", "recipient"],
};
export const bankRules: BankSlipRules[] = [
  {
    ...base,
    code: "KBANK",
    detect: /กสิกร|kbank|kasikorn/i,
    amountLabels: ["จำนวนเงินที่โอน", ...base.amountLabels],
    referenceLabels: ["เลขที่ธุรกรรม", ...base.referenceLabels],
  },
  {
    ...base,
    code: "SCB",
    detect: /ไทยพาณิชย์|scb|siam commercial/i,
    referenceLabels: ["เลขที่อ้างอิง", "transaction id", ...base.referenceLabels],
  },
  {
    ...base,
    code: "KTB",
    detect: /กรุงไทย|krungthai|ktb/i,
    amountLabels: ["ยอดโอน", ...base.amountLabels],
    referenceLabels: ["หมายเลขรายการ", ...base.referenceLabels],
  },
  {
    ...base,
    code: "BBL",
    detect: /กรุงเทพ|bangkok bank/i,
    referenceLabels: [
      "หมายเลขอ้างอิง",
      "transaction no\\.?",
      ...base.referenceLabels,
    ],
  },
  {
    ...base,
    code: "BAY",
    detect: /กรุงศรี|krungsri/i,
    amountLabels: ["จำนวนเงินโอน", ...base.amountLabels],
  },
  {
    ...base,
    code: "TTB",
    detect: /ทหารไทย|ธนชาต|ttb/i,
    referenceLabels: [
      "หมายเลขธุรกรรม",
      "transaction reference",
      ...base.referenceLabels,
    ],
  },
  {
    ...base,
    code: "GSB",
    detect: /ออมสิน|government savings/i,
    referenceLabels: ["หมายเลขอ้างอิง", ...base.referenceLabels],
  },
];
export const genericRules: BankSlipRules = {
  ...base,
  code: "GENERIC",
  detect: /.*/,
};
export function fieldPattern(labels: string[], value: string) {
  return new RegExp(`(?:${labels.join("|")})[\\s:]*${value}`, "i");
}
