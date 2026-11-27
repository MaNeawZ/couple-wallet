import { test, expect } from "@playwright/test";
test("fails closed without configuration and shows Thai setup guidance", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/login/);
  await expect(
    page.getByRole("heading", { name: "กระเป๋าของเรา" }),
  ).toBeVisible();
  await expect(page.getByText("รอตั้งค่าการเชื่อมต่อ")).toBeVisible();
});
test("manifest declares installable icons and share target", async ({
  request,
}) => {
  const r = await request.get("/manifest.webmanifest");
  expect(r.ok()).toBeTruthy();
  const m = await r.json();
  expect(m.display).toBe("standalone");
  expect(m.icons.some((i: any) => i.sizes === "512x512")).toBeTruthy();
  expect(m.share_target.action).toBe("/share-target");
  expect((await request.get("/icons/icon-192.png")).ok()).toBeTruthy();
});
test("financial API denies anonymous access", async ({ request }) => {
  const r = await request.get("/api/finance/transactions");
  expect(r.status()).toBeGreaterThanOrEqual(400);
  expect((await r.json()).data).toBeUndefined();
});
test("private pages are not service worker cache targets", async ({
  request,
}) => {
  const sw = await request.get("/sw.js");
  expect(sw.ok()).toBeTruthy();
  expect(await sw.text()).toContain("Never cache authenticated HTML");
  expect((await request.get("/api/cron")).status()).toBe(401);
});
test("login works at mobile width without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
