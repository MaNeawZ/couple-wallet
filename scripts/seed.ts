import { database, getPool } from "../src/db";
const categories = [
  { name: "อาหารและเครื่องดื่ม", color: "#7da58e", kind: "EXPENSE" },
  { name: "เดินทาง", color: "#d9ac8b", kind: "EXPENSE" },
  { name: "บ้านและการใช้ชีวิต", color: "#9aabc0", kind: "EXPENSE" },
  { name: "ช้อปปิ้ง", color: "#c6a2b3", kind: "EXPENSE" },
  { name: "สุขภาพ", color: "#a3b8a7", kind: "EXPENSE" },
  { name: "เงินเดือน", color: "#267b67", kind: "INCOME" },
];
await database.atomic(async (tx) => {
  await tx.query("SELECT pg_advisory_xact_lock(47298303)");
  const { rows: users } = await tx.query(
    "SELECT id,household_id FROM users ORDER BY slot",
  );
  if (!users.length)
    throw new Error(
      "Sign in with an allowed Google account before seeding categories.",
    );
  for (const user of users)
    for (const visibility of ["PERSONAL", "SHARED"])
      for (const c of categories) {
        if (visibility === "SHARED" && user !== users[0]) continue;
        await tx.query(
          "INSERT INTO categories(owner_id,household_id,name,kind,visibility,color) SELECT $1,$2,$3,$4,$5,$6 WHERE NOT EXISTS(SELECT 1 FROM categories WHERE household_id=$2 AND name=$3 AND visibility=$5 AND (visibility='SHARED' OR owner_id=$1))",
          [user.id, user.household_id, c.name, c.kind, visibility, c.color],
        );
      }
});
console.info(
  "Seeded categories only; no users, balances or transactions fabricated.",
);
await getPool().end();
