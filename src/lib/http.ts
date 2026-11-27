import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./domain";
export function ok(data: unknown, status = 200) {
  return NextResponse.json(
    { data },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}
export function failure(error: unknown) {
  if (error instanceof ZodError)
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบช่องที่กรอก",
        },
      },
      { status: 400 },
    );
  if (error instanceof AppError)
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  const code = (error as { code?: string }).code;
  if (code === "23505")
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "ข้อมูลซ้ำกับรายการที่มีอยู่" } },
      { status: 409 },
    );
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "ไม่สามารถดำเนินการได้ กรุณาตรวจสอบการตั้งค่าหรือลองอีกครั้ง",
      },
    },
    { status: 500 },
  );
}
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const target = new URL(request.url).origin;
  if (origin !== target)
    throw new AppError("FORBIDDEN", "แหล่งที่มาของคำขอไม่ถูกต้อง", 403);
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 4 * 1024 * 1024)
    throw new AppError("VALIDATION_ERROR", "ไฟล์หรือข้อมูลมีขนาดใหญ่เกินไป", 413);
}
