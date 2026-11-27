# Couple Wallet

เว็บการเงินภาษาไทยสำหรับ Google Account ที่อนุญาตเพียงสองบัญชี ใช้ Next.js App Router, React, TypeScript, Neon PostgreSQL และ Auth.js รุ่น stable (next-auth v4)

ใช้ `dev` สำหรับพัฒนา และ `prd` สำหรับเตรียมปล่อย production การ push โค้ดขึ้น GitHub ไม่ได้หมายความว่า deploy หรือตั้งค่าบริการภายนอกเสร็จแล้ว **ยังไม่ควรถือว่า production-ready** จนตั้งค่าบริการจริง ผ่านการทดสอบ OAuth, Neon, Blob, OCR และ push บนอุปกรณ์จริง รวมถึงรายการที่ยังไม่ครบใน [REQUIREMENT_TRACEABILITY](docs/REQUIREMENT_TRACEABILITY.md)

## เริ่มใช้งานบน Windows

ต้องมี Node.js 22.12 ขึ้นไป และ Bun 1.2.19 ขึ้นไป ติดตั้ง Bun ตาม [เอกสาร Bun](https://bun.sh/docs/installation) หาก PowerShell บล็อก `bun.ps1` ให้ใช้ `bun.cmd` โดยไม่ต้องเปลี่ยน execution policy ทั้งเครื่อง

```powershell
bun.cmd install --frozen-lockfile
Copy-Item .env.example .env.local
# กรอกค่าจริงใน .env.local
bun.cmd run db:migrate
bun.cmd run dev
```

เข้า `http://localhost:3000` ถ้ายังไม่ตั้งค่า ระบบจะแสดงคำแนะนำการตั้งค่าและปฏิเสธ API การเงิน ไม่มีข้อมูลจำลองหรือบัญชีทดสอบใน production

หลัง Google Login ครั้งแรกแล้ว รัน `bun.cmd run db:seed` เพื่อเพิ่มหมวดหมู่พื้นฐาน ไม่มีการสร้างผู้ใช้ เงินคงเหลือ หรือรายการสมมติ

## ตั้งค่าบริการ

1. สร้าง Neon project เลือก region ใกล้ Singapore และแยกฐานข้อมูล dev / production ใช้ pooled connection เป็น `DATABASE_URL` และ direct connection เป็น `DATABASE_URL_UNPOOLED` ดู [Neon driver](https://neon.com/docs/serverless/serverless-driver)
2. สร้าง OAuth web client ใน Google Cloud Console กำหนด consent screen / test users ให้สองบัญชี เพิ่ม callback `http://localhost:3000/api/auth/callback/google` และ `https://YOUR_DOMAIN/api/auth/callback/google` ใส่ client ID/secret ใน `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` ดู [Google provider](https://next-auth.js.org/providers/google)
3. ตั้ง `ALLOWED_GOOGLE_EMAILS` เป็นอีเมลที่ต่างกันสองบัญชีคั่นด้วย comma ต้องเป็น Google email ที่ verified ระบบผูกกับ provider subject และไม่ย้ายข้อมูลให้บัญชีอื่นเพียงเพราะอีเมลเปลี่ยน
4. สร้าง secret เช่น `bun.cmd -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` นำค่าไปใส่ `AUTH_SECRET` และสร้างอีกค่าหนึ่งสำหรับ `CRON_SECRET` ห้าม commit secret
5. สร้าง **Private** Vercel Blob store และเชื่อม token กับ environment ที่ถูกต้อง ตั้ง `BLOB_READ_WRITE_TOKEN` ดู [private Blob](https://vercel.com/docs/vercel-blob/private-storage) ใช้ store แยก dev / production
6. สร้าง VAPID ด้วย `bun.cmd x web-push generate-vapid-keys --json` ตั้ง public/private key และ `VAPID_SUBJECT` เป็น `mailto:` ของผู้ดูแล
7. ตั้ง `NEXTAUTH_URL`, `APP_URL`, `NEXT_PUBLIC_APP_URL` เป็น canonical URL ของ environment นั้น ค่า public ถูกฝังตอน build จึงต้อง build ใหม่เมื่อเปลี่ยน public VAPID

รายการตัวแปรและคำอธิบายอยู่ใน [.env.example](.env.example) ห้ามใส่ค่าลับในตัวแปร `NEXT_PUBLIC_*`

## ตรวจสอบ

```powershell
bun.cmd run lint
bun.cmd run typecheck
bun.cmd run test
bun.cmd run build
bun.cmd x playwright install chromium
bun.cmd run test:e2e
```

Integration tests ใช้ PGlite (PostgreSQL ภายใน process) รัน SQL migration จริงและ application service จริง ไม่ใช้ฐานข้อมูล production E2E ปัจจุบันครอบคลุมหน้า public / fail-closed / manifest และการตอบ API สำหรับผู้ไม่เข้าสู่ระบบ ยังไม่มี E2E OAuth ครบ workflow ดู [TESTING](docs/TESTING.md)

## Deploy / Git

ตรวจ diff และสร้าง initial commit บน `dev` ก่อนสร้าง `prd` จาก commit ที่ต้องการปล่อย จากนั้น push ไป origin เชื่อม repository กับ Vercel ตั้ง Production Branch เป็น **prd** และตั้ง env แยก Preview / Production ดู [DEPLOYMENT](docs/DEPLOYMENT.md)

การ merge เข้า prd จึงจะปล่อย production ไม่มี script deploy หรือ migration ที่รันเองโดยไม่ตั้งค่า Migration runner ใช้ direct connection, advisory lock และ hash กันแก้ migration ที่ใช้แล้ว ห้ามใช้ reset/schema push กับ production สำรองก่อน migration

Vercel config ใช้ `sin1` และ cron `0 1 * * *` (ประมาณ 08:00 ไทย วันละครั้ง; Hobby ไม่รับประกันตรงนาที) เป้าหมาย 0 บาทขึ้นอยู่กับ quota และเงื่อนไขบัญชีจริง ไม่มีการเปิด paid plan อัตโนมัติ ดู [Free tier และข้อจำกัด](docs/DEPLOYMENT.md)

## ใช้บนมือถือและสำรองข้อมูล

Android: เปิด HTTPS ใน Chrome แล้วเลือกติดตั้ง หรือใช้ปุ่มติดตั้งเมื่อ browser อนุญาต iPhone: Safari → แชร์ → เพิ่มไปยังหน้าจอโฮม เปิดแอปจากไอคอนก่อนอนุญาต push ดู [PWA](docs/PWA.md) และ [รายการทดสอบมือถือ](docs/TESTING.md)

ส่งออก CSV/Excel ได้เฉพาะข้อมูลที่บัญชีนั้นมีสิทธิ์ ไม่ใช่ database backup เต็มระบบ สำรอง PostgreSQL ด้วยเครื่องมือ Neon/`pg_dump` ผ่าน direct URL และสำรอง Private Blob แยก พร้อมเก็บ metadata ที่เชื่อมกับไฟล์อย่างปลอดภัย ทดสอบ restore ในฐานข้อมูลแยกก่อนใช้งานจริง

## โครงสร้าง

`src/app` routes / API, `src/components` UI, `src/modules/finance` application service, `src/lib` money/auth/storage/offline, `src/db/schema` Drizzle, `src/db/migrations` SQL, `tests` unit/integration/E2E, `docs` architecture / security / user guide / traceability
