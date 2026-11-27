import { getServerSession } from "next-auth";
import { authOptions } from "@/modules/auth/options";
import { AppError } from "./domain";
import type { Actor } from "@/modules/finance/service";
import { configured } from "./env";
export async function requireActor(): Promise<Actor> {
  if (!configured())
    throw new AppError("UNAUTHORIZED", "กรุณาตั้งค่าระบบและเข้าสู่ระบบ", 401);
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    throw new AppError("UNAUTHORIZED", "กรุณาเข้าสู่ระบบ", 401);
  return {
    id: session.user.id,
    householdId: session.user.householdId,
    email: session.user.email || "",
    name: session.user.name || "",
    image: session.user.image,
  };
}
