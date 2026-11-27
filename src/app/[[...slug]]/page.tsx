import { redirect, notFound } from "next/navigation";
import { configured } from "@/lib/env";
import { requireActor } from "@/lib/auth";
import { Workspace } from "@/components/workspace";
import { AppError } from "@/lib/domain";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  if (!configured()) redirect("/login");
  let actor;
  try {
    actor = await requireActor();
  } catch (e) {
    if (e instanceof AppError && e.status === 401) redirect("/login");
    throw e;
  }
  const slug = (await params).slug?.join("/") || "dashboard";
  if (
    ![
      "dashboard",
      "transactions",
      "wallets",
      "shared",
      "budgets",
      "savings",
      "recurring",
      "reports",
      "calendar",
      "notifications",
      "settings",
      "categories",
      "wishlist",
    ].includes(slug)
  )
    notFound();
  return <Workspace actor={actor} section={slug} />;
}
