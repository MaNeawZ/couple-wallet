import { database } from "@/db";
import { requireActor } from "@/lib/auth";
import { failure, ok, checkOrigin } from "@/lib/http";
import { ensure } from "@/lib/domain";
import { storage } from "@/lib/storage";
import { createHash } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import { rateLimit } from "@/lib/rate-limit";
import { authorizedAttachment } from "@/modules/finance/evidence";
type Context = { params: Promise<{ path: string[] }> };
export async function GET(req: Request, { params }: Context) {
  try {
    const a = await requireActor();
    const [id] = (await params).path;
    z.uuid().parse(id);
    const attachment = await authorizedAttachment(database, a, id);
    const stream = await storage.read(attachment.storage_path);
    ensure(stream, "ไม่พบไฟล์", "NOT_FOUND", 404);
    if (new URL(req.url).searchParams.get("thumbnail") === "1") {
      const bytes = Buffer.from(await new Response(stream).arrayBuffer());
      const thumbnail = await sharp(bytes)
        .resize(400, 400, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 75 })
        .toBuffer();
      return new Response(new Uint8Array(thumbnail), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return new Response(stream, {
      headers: {
        "Content-Type": attachment.content_type,
        "Cache-Control": "private, no-store",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request, { params }: Context) {
  let path: string | undefined;
  try {
    checkOrigin(req);
    const a = await requireActor();
    await rateLimit(a.id, "upload", 15);
    const [txId] = (await params).path;
    z.uuid().parse(txId);
    const {
      rows: [t],
    } = await database.query(
      "SELECT visibility FROM transactions WHERE id=$1 AND created_by=$2 AND household_id=$3 AND deleted_at IS NULL",
      [txId, a.id, a.householdId],
    );
    ensure(t, "ไม่พบรายการที่แนบไฟล์ได้", "NOT_FOUND", 404);
    const form = await req.formData();
    const file = form.get("file");
    ensure(
      file instanceof File && file.size > 0 && file.size <= 3 * 1024 * 1024,
      "ใช้รูป JPEG, PNG หรือ WebP ขนาดไม่เกิน 3 MB",
    );
    const bytes = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(bytes, {
      limitInputPixels: 20_000_000,
    }).metadata();
    ensure(
      ["jpeg", "png", "webp"].includes(metadata.format || ""),
      "ชนิดไฟล์ไม่รองรับ",
    );
    const hash = createHash("sha256").update(bytes).digest("hex");
    const cleaned = await sharp(bytes, { limitInputPixels: 20_000_000 })
      .rotate()
      .jpeg({ quality: 92 })
      .toBuffer();
    // Sharing is opt-in for an explicitly redacted copy; original uploads remain owner-only.
    const shared =
      form.get("redactedCopy") === "true" && t.visibility === "SHARED";
    const result = await database.atomic(async (tx) => {
      await tx.query("SELECT id FROM households WHERE id=$1 FOR UPDATE", [
        a.householdId,
      ]);
      const {
        rows: [current],
      } = await tx.query(
        "SELECT image_hash FROM transactions WHERE id=$1 AND created_by=$2 AND household_id=$3 AND deleted_at IS NULL FOR UPDATE",
        [txId, a.id, a.householdId],
      );
      ensure(current, "ไม่พบรายการที่แนบไฟล์ได้", "NOT_FOUND", 404);
      const {
        rows: [otherEvidence],
      } = await tx.query(
        "SELECT f.id FROM attachments f JOIN transactions t ON t.id=f.transaction_id WHERE t.household_id=$1 AND t.deleted_at IS NULL AND f.sha256=$2 AND f.transaction_id<>$3 LIMIT 1",
        [a.householdId, hash, txId],
      );
      ensure(
        !otherEvidence,
        "มีหลักฐานอ้างอิงนี้ในระบบแล้ว กรุณาเชื่อมกับรายการเดิม",
        "DUPLICATE_TRANSACTION",
        409,
      );
      const {
        rows: [usage],
      } = await tx.query(
        "SELECT coalesce(sum(file_size),0)::text bytes FROM attachments",
      );
      ensure(
        Number(usage.bytes) + cleaned.length <=
          Number(process.env.STORAGE_QUOTA_BYTES || 900_000_000),
        "พื้นที่เก็บสลิปถึงขีดจำกัดที่ตั้งไว้",
        "STORAGE_QUOTA_EXCEEDED",
        413,
      );
      const {
        rows: [existing],
      } = await tx.query(
        "SELECT id FROM attachments WHERE transaction_id=$1 AND sha256=$2 AND uploaded_by=$3",
        [txId, hash, a.id],
      );
      if (existing) return existing;
      if (!shared) {
        const {
          rows: [first],
        } = await tx.query(
          "SELECT id FROM attachments WHERE transaction_id=$1 AND NOT shared LIMIT 1",
          [txId],
        );
        if (!first) {
          ensure(
            !current.image_hash || current.image_hash === hash,
            "รูปนี้ไม่ตรงกับหลักฐานที่เลือกไว้ กรุณาเลือกไฟล์เดิม",
          );
          await tx.query("UPDATE transactions SET image_hash=$2 WHERE id=$1", [
            txId,
            hash,
          ]);
        }
      }
      path = await storage.upload(
        `${a.householdId}/${a.id}/${txId}/${crypto.randomUUID()}.jpg`,
        cleaned,
        "image/jpeg",
      );
      const {
        rows: [f],
      } = await tx.query(
        "INSERT INTO attachments(transaction_id,uploaded_by,storage_path,original_filename,content_type,file_size,sha256,shared) VALUES($1,$2,$3,$4,'image/jpeg',$5,$6,$7) RETURNING id",
        [
          txId,
          a.id,
          path,
          file.name.slice(0, 200),
          cleaned.length,
          hash,
          shared,
        ],
      );
      return f;
    });
    return ok(result, 201);
  } catch (e) {
    if (path) await storage.remove(path).catch(() => {});
    return failure(e);
  }
}
