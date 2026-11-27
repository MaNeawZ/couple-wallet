import { database } from "@/db";
import { requireActor } from "@/lib/auth";
import { failure, ok } from "@/lib/http";
import { z } from "zod";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ transactionId: string }> },
) {
  try {
    const a = await requireActor();
    const id = z.uuid().parse((await params).transactionId);
    return ok(
      (
        await database.query(
          "SELECT f.id,f.original_filename,f.file_size,f.shared FROM attachments f JOIN transactions t ON t.id=f.transaction_id WHERE t.id=$1 AND t.household_id=$2 AND t.deleted_at IS NULL AND (f.uploaded_by=$3 OR (f.shared AND t.visibility='SHARED'))",
          [id, a.householdId, a.id],
        )
      ).rows,
    );
  } catch (e) {
    return failure(e);
  }
}
