import type { SqlClient } from "@/db";
import type { Actor } from "./service";
import { ensure } from "@/lib/domain";
export async function authorizedAttachment(
  db: SqlClient,
  a: Actor,
  id: string,
) {
  const {
    rows: [file],
  } = await db.query(
    "SELECT f.id,f.storage_path,f.content_type FROM attachments f JOIN transactions t ON t.id=f.transaction_id WHERE f.id=$1 AND t.household_id=$2 AND t.deleted_at IS NULL AND (f.uploaded_by=$3 OR (f.shared AND t.visibility='SHARED'))",
    [id, a.householdId, a.id],
  );
  ensure(file, "ไม่พบไฟล์ที่คุณมีสิทธิ์", "NOT_FOUND", 404);
  return file;
}
