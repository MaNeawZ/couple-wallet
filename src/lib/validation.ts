import { z } from "zod";
export const money = z
  .string()
  .regex(/^\d{1,15}(\.\d{1,2})?$/)
  .refine(
    (v) => BigInt(v.replace(".", "").replace(/^0+/, "") || "0") > 0n,
    "จำนวนเงินต้องมากกว่า 0",
  );
export const visibility = z.enum(["PERSONAL", "SHARED"]);
export const transactionInput = z.object({
  type: z.enum([
    "INCOME",
    "EXPENSE",
    "TRANSFER",
    "CONTRIBUTION",
    "FUND_WITHDRAWAL",
    "SETTLEMENT",
    "REFUND",
    "ADJUSTMENT",
    "CREDIT_CARD_PAYMENT",
  ]),
  amount: money,
  adjustmentDirection: z.enum(["INCREASE", "DECREASE"]).default("INCREASE"),
  walletId: z.uuid(),
  destinationWalletId: z.uuid().optional(),
  categoryId: z.uuid().optional(),
  visibility: visibility.default("PERSONAL"),
  merchant: z.string().max(200).default(""),
  description: z.string().max(500).default(""),
  note: z.string().max(2000).default(""),
  transactionDate: z.iso.datetime({ offset: true }),
  originalId: z.uuid().optional(),
  bankCode: z.string().max(30).optional(),
  reference: z.string().min(4).max(200).optional(),
  qrHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  imageHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  splitWeights: z
    .tuple([
      z.number().int().min(0).max(10000),
      z.number().int().min(0).max(10000),
    ])
    .default([50, 50]),
  splitAmounts: z
    .tuple([
      z.string().regex(/^\d{1,15}(\.\d{1,2})?$/),
      z.string().regex(/^\d{1,15}(\.\d{1,2})?$/),
    ])
    .optional(),
  idempotencyKey: z.uuid(),
});
export type TransactionInput = z.infer<typeof transactionInput>;
export const walletInput = z.object({
  icon: z.string().max(30).default("wallet"),
  name: z.string().trim().min(1).max(100),
  type: z.enum([
    "CASH",
    "BANK_ACCOUNT",
    "CREDIT_CARD",
    "E_WALLET",
    "SHARED_FUND",
  ]),
  openingBalance: z
    .string()
    .regex(/^-?\d{1,15}(\.\d{1,2})?$/)
    .default("0"),
  color: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .default("#267b67"),
  bank: z.string().max(100).default(""),
  creditLimit: money.optional(),
  closingDay: z.number().int().min(1).max(31).optional(),
  dueDay: z.number().int().min(1).max(31).optional(),
  minimumBalance: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .default("0"),
});
export const planInput = z
  .object({
    kind: z.enum(["BUDGET", "SAVING", "RECURRING", "WISHLIST"]),
    icon: z.string().max(30).default("target"),
    name: z.string().trim().min(1).max(150),
    visibility: visibility.default("PERSONAL"),
    amount: money,
    walletId: z.uuid().optional(),
    categoryId: z.uuid().optional(),
    startDate: z.iso.date(),
    endDate: z.iso.date().optional(),
    frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate)
  .refine((v) => v.kind !== "RECURRING" || !!v.frequency);
