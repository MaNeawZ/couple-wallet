import { z } from "zod";
export function readEnv() {
  return z
    .object({
      DATABASE_URL: z.url(),
      AUTH_SECRET: z.string().min(32),
      AUTH_GOOGLE_ID: z.string().min(1),
      AUTH_GOOGLE_SECRET: z.string().min(1),
      ALLOWED_GOOGLE_EMAILS: z
        .string()
        .transform((v) => v.split(",").map((s) => s.trim().toLowerCase()))
        .refine(
          (v) =>
            v.length === 2 &&
            new Set(v).size === 2 &&
            v.every((x) => z.email().safeParse(x).success),
          "ต้องกำหนดอีเมล Google ที่แตกต่างกัน 2 บัญชี",
        ),
      NEXTAUTH_URL: z.url().optional(),
    })
    .parse(process.env);
}
export function configured() {
  return !!(
    process.env.DATABASE_URL &&
    process.env.AUTH_SECRET &&
    process.env.AUTH_GOOGLE_ID &&
    process.env.AUTH_GOOGLE_SECRET &&
    process.env.ALLOWED_GOOGLE_EMAILS
  );
}
