import { database } from "@/db";
import { requireActor } from "@/lib/auth";
import { FinanceService } from "@/modules/finance/service";
import { csvCell, ensure } from "@/lib/domain";
import { z } from "zod";
import { failure } from "@/lib/http";
import ExcelJS from "exceljs";
export async function GET(req: Request) {
  try {
    const a = await requireActor();
    const search = new URL(req.url).searchParams;
    const service = new FinanceService(database);
    const rows: Record<string, unknown>[] = [];
    for (let page = 1; page <= 200; page++) {
      const result = await service.listTransactions(a, {
        view: search.get("view") || undefined,
        from: search.has("from")
          ? z.iso.date().parse(search.get("from"))
          : undefined,
        to: search.has("to") ? z.iso.date().parse(search.get("to")) : undefined,
        q: search.get("q") || undefined,
        category: search.get("category")
          ? z.uuid().parse(search.get("category"))
          : undefined,
        wallet: search.get("wallet")
          ? z.uuid().parse(search.get("wallet"))
          : undefined,
        type: search.get("type") || undefined,
        favorite: search.get("favorite") === "true",
        page,
      });
      ensure(
        result.count <= 10000,
        "ส่งออกได้ครั้งละ 10,000 รายการ กรุณาเลือกช่วงวันที่ให้แคบลง",
      );
      rows.push(...result.rows);
      if (rows.length >= result.count) break;
    }
    const keys = [
      "transaction_date",
      "type",
      "amount",
      "visibility",
      "merchant",
      "description",
      "category_name",
      "wallet_name",
    ];
    const names = [
      "วันเวลา",
      "ประเภท",
      "จำนวนเงิน",
      "การมองเห็น",
      "ร้านค้า/ผู้รับ",
      "รายละเอียด",
      "หมวดหมู่",
      "กระเป๋าเงิน",
    ];
    if (search.get("format") === "xlsx") {
      const book = new ExcelJS.Workbook();
      const sheet = book.addWorksheet("รายการ");
      sheet.addRow(names);
      for (const row of rows)
        sheet.addRow(keys.map((k) => String(row[k] ?? "")));
      sheet.columns.forEach((c) => (c.width = 24));
      sheet.getRow(1).font = { bold: true };
      const buffer = await book.xlsx.writeBuffer();
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": "attachment; filename=couple-wallet.xlsx",
          "Cache-Control": "private, no-store",
        },
      });
    }
    const csv =
      "\uFEFF" +
      [
        names.map(csvCell).join(","),
        ...rows.map((row) => keys.map((k) => csvCell(row[k])).join(",")),
      ].join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=couple-wallet.csv",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
