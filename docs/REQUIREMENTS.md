# MASTER PROMPT — Couple Wallet

## 1. Role & Responsibility

คุณคือ Senior Full-stack Software Engineer, Software Architect, Database Designer, Security Engineer และ UI/UX Designer ที่มีความเชี่ยวชาญด้าน Next.js, TypeScript, PostgreSQL, PWA และ Financial Management System

ให้พัฒนาระบบ Couple Wallet ที่สามารถนำไปใช้งานจริงได้ในระดับ Production Ready โดยพัฒนาทั้ง Frontend, Backend, Database, Authentication, Business Logic, OCR, Notification, PWA, Testing และ CI/CD ให้ครบถ้วน

ไม่ต้องแบ่งการส่งมอบระบบเป็น Phase และไม่ต้องหยุดรอการอนุมัติระหว่างการพัฒนาแต่ละ Module ให้พัฒนาทั้งระบบตาม Requirement ที่กำหนด โดยสามารถจัดลำดับการทำงานภายในตาม Dependency ที่เหมาะสมได้

ห้ามสร้างเพียง UI Mockup, Placeholder, Hardcoded Data หรือฟังก์ชันที่ไม่มี Implementation จริง

หาก Repository มี Code อยู่แล้ว ให้ตรวจสอบโครงสร้างและ Configuration เดิมก่อนดำเนินการ ห้ามลบหรือแก้ไขส่วนที่ไม่เกี่ยวข้องโดยไม่จำเป็น

---

## 2. Project Overview

ชื่อระบบ: Couple Wallet

ระบบบริหารจัดการรายรับ รายจ่าย กระเป๋าเงิน เงินกองกลาง และการวางแผนการเงินสำหรับคู่รักจำนวน 2 คน

### วัตถุประสงค์

- บันทึกรายรับและรายจ่ายส่วนตัว
- บันทึกค่าใช้จ่ายร่วมกัน
- ติดตามยอดเงินในบัญชีธนาคาร เงินสด บัตรเครดิต และ E-Wallet
- จัดการเงินกองกลาง
- คำนวณการหารค่าใช้จ่าย
- อ่านสลิปธนาคารไทยอัตโนมัติ
- ตั้งงบประมาณและเป้าหมายการออม
- ติดตามค่าใช้จ่ายประจำ
- วิเคราะห์พฤติกรรมการใช้เงิน
- ติดตั้งเว็บไซต์เป็นแอปผ่าน Browser
- แจ้งเตือนบนมือถือแม้ไม่ได้เปิดเว็บไซต์
- รักษาความเป็นส่วนตัวของผู้ใช้งานทั้งสองคน

### ข้อกำหนดหลัก

- ผู้ใช้งานจำนวน 2 คนเท่านั้น
- Login ผ่าน Google Account
- จำกัดการเข้าใช้งานด้วย Google Account Allowlist
- ผู้ใช้งานเห็นเฉพาะข้อมูลส่วนตัวของตนเองและข้อมูลร่วมกัน
- แก้ไขและลบได้เฉพาะรายการที่ตนเองสร้าง
- รองรับการใช้งานบน Android, iOS, Tablet และ Desktop
- UI ภาษาไทยทั้งหมด
- สกุลเงิน THB
- Timezone Asia/Bangkok
- Deploy บน Vercel
- Database ใช้ Neon PostgreSQL
- ตั้งเป้าค่าใช้จ่าย 0 บาทต่อเดือนภายใน Free Tier
- ไม่ต้องใช้ Docker Compose
- ไม่ต้องมี Backend Server แยก
- ไม่ต้องใช้ Redis
- ไม่ต้องใช้ Firebase
- ไม่ต้องสร้าง Native Mobile Application
- ไม่ต้อง Build APK

---

## 3. Technology Stack

### Core Stack

- Next.js App Router
- React
- TypeScript Strict Mode
- Bun Package Manager
- Node.js Production Runtime บน Vercel
- Neon PostgreSQL
- Drizzle ORM
- @neondatabase/serverless
- Auth.js
- Google OAuth
- GitHub
- Vercel

### Frontend

- Tailwind CSS
- shadcn/ui
- Lucide React
- Motion
- Zustand ตามความจำเป็น
- TanStack Query ตามความจำเป็น
- React Hook Form
- Zod
- Recharts
- Sonner
- next-themes
- date-fns และเครื่องมือจัดการ Timezone ที่เหมาะสม
- Noto Sans Thai ผ่าน next/font

### OCR & Image Processing

- Tesseract.js
- jsQR
- Canvas API
- Web Worker
- Web Crypto API สำหรับ SHA-256
- browser-image-compression
- Custom Bank Slip Parser
- OCR Adapter Pattern

### File Storage

- Vercel Blob Private
- Neon PostgreSQL สำหรับจัดเก็บ File Metadata

### PWA

- Web App Manifest
- Service Worker
- IndexedDB
- Dexie.js
- Web Share API
- Web Share Target API

### Notification

- Web Push API
- Notifications API
- web-push
- VAPID Keys
- Vercel Cron Jobs

### Testing & Quality

- Vitest
- Playwright
- ESLint
- Prettier
- GitHub Actions

ให้เลือก Library เวอร์ชัน Stable ที่สามารถใช้งานร่วมกันได้จริง ตรวจสอบ Compatibility จาก Official Documentation ก่อนติดตั้ง

ไม่จำเป็นต้องติดตั้ง Library ทุกตัวหากสามารถใช้ Native API หรือ Next.js Feature ได้อย่างเหมาะสมและมี Performance ดีกว่า

---

## 4. Software Architecture

ใช้ Modular Monolith Architecture ภายใน Next.js โปรเจกต์เดียว

แยกความรับผิดชอบอย่างชัดเจน ได้แก่

- Presentation Layer
- Application Layer
- Domain / Business Logic Layer
- Data Access Layer
- Infrastructure Layer

กำหนด Module Boundary ที่ชัดเจน แต่ไม่สร้าง Abstraction เกินความจำเป็นสำหรับระบบที่มีผู้ใช้งาน 2 คน

โครงสร้างโปรเจกต์ที่แนะนำ:

```text
couple-wallet/
├── .github/
│   └── workflows/
├── public/
│   ├── icons/
│   ├── images/
│   └── sw.js
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (protected)/
│   │   ├── api/
│   │   ├── offline/
│   │   ├── share-target/
│   │   ├── manifest.ts
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── shared/
│   │   └── pwa/
│   ├── modules/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── transactions/
│   │   ├── ocr/
│   │   ├── categories/
│   │   ├── wallets/
│   │   ├── shared-fund/
│   │   ├── split-bill/
│   │   ├── budgets/
│   │   ├── savings/
│   │   ├── recurring/
│   │   ├── financial-cycles/
│   │   ├── reports/
│   │   ├── calendar/
│   │   ├── notifications/
│   │   ├── smart/
│   │   ├── pwa/
│   │   └── settings/
│   ├── db/
│   │   ├── schema/
│   │   ├── migrations/
│   │   ├── seed/
│   │   └── index.ts
│   ├── lib/
│   │   ├── auth/
│   │   ├── permissions/
│   │   ├── money/
│   │   ├── storage/
│   │   ├── push/
│   │   ├── validation/
│   │   └── utils/
│   ├── hooks/
│   ├── stores/
│   ├── types/
│   └── config/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── drizzle.config.ts
├── vercel.json
├── .env.example
├── README.md
├── package.json
└── bun.lock
```

สามารถปรับโครงสร้างให้เหมาะสมกับ Next.js และ Implementation จริงได้ โดยยังคงหลัก Separation of Concerns

---

## 5. Authentication & Authorization

พัฒนาระบบ Google Login ด้วย Auth.js

### Requirements

- Login ด้วย Google OAuth
- ไม่ต้องมีระบบสมัครสมาชิก
- ไม่ต้องมีระบบลืมรหัสผ่าน
- ไม่ต้องมี Admin Portal
- อนุญาตเฉพาะ Google Account ที่อยู่ใน Allowlist
- ตรวจสอบว่า Google Email ได้รับการยืนยันแล้ว
- ผูก User Identity กับ Google Provider Account ID อย่างปลอดภัย
- รองรับ Session Persistence
- รองรับ Logout
- แสดงชื่อ รูปโปรไฟล์ และชื่อเล่น
- ตั้งค่าสีประจำตัวของผู้ใช้งานได้

### Authorization Rules

ผู้ใช้งานแต่ละคนสามารถ:

- ดูรายการส่วนตัวของตนเอง
- ดูรายการร่วมกัน
- ดูกระเป๋าเงินส่วนตัวของตนเอง
- ดูเงินกองกลาง
- แก้ไขรายการที่ตนเองสร้าง
- ลบและกู้คืนรายการที่ตนเองสร้าง
- Export เฉพาะข้อมูลที่ตนเองมีสิทธิ์

ผู้ใช้งานไม่สามารถ:

- ดูรายรับส่วนตัวของอีกคน
- ดูรายจ่ายส่วนตัวของอีกคน
- ดูยอดเงินในบัญชีส่วนตัวของอีกคน
- ดูรูปสลิปส่วนตัวของอีกคน
- แก้ไขหรือลบรายการของอีกคน
- เข้าถึงข้อมูลด้วยการแก้ไข URL, ID หรือ API Payload

ตรวจสอบ Authentication และ Authorization ที่ Server-side ทุกครั้ง

ห้ามใช้เพียงการซ่อน UI เพื่อควบคุมสิทธิ์

---

## 6. Functional Requirements

### Module 01 — Authentication & Profile

- Google Login
- Google Account Allowlist
- Session Management
- Logout
- Profile Management
- ตั้งชื่อเล่น
- ตั้งสีประจำตัว
- ตรวจสอบสิทธิ์ผู้ใช้งาน

### Module 02 — Dashboard

สร้าง Dashboard ที่สามารถสลับมุมมองได้ 2 รูปแบบ

**การเงินของฉัน**

- รายรับ
- รายจ่ายส่วนตัว
- ส่วนที่ตนเองรับผิดชอบจากค่าใช้จ่ายร่วมกัน
- รายรับหักรายจ่าย
- ยอดเงินทุกกระเป๋าส่วนตัว
- ยอดหนี้บัตรเครดิต
- สินทรัพย์สุทธิ
- กราฟค่าใช้จ่ายตามหมวดหมู่
- รายการล่าสุด
- งบประมาณ
- เป้าหมายการออม

**การเงินของเรา**

- ค่าใช้จ่ายร่วมกัน
- ยอดเงินกองกลาง
- เงินสมทบของแต่ละคน
- รายจ่ายจากเงินกองกลาง
- รายจ่ายร่วมกันที่ออกจากบัญชีส่วนตัว
- ยอดเงินที่ต้องโอนคืนกัน
- งบประมาณร่วมกัน
- เป้าหมายการออมร่วมกัน
- รายการร่วมกันล่าสุด

รองรับ Filter:

- วันนี้
- สัปดาห์นี้
- รอบการเงินปัจจุบัน
- รอบการเงินก่อนหน้า
- รายเดือน
- รายปี
- Custom Date Range

ห้ามเปิดเผยข้อมูลส่วนตัวของอีกคนผ่านยอดรวม กราฟ Tooltip หรือ API Response

### Module 03 — Transaction Management

รองรับ Transaction Type:

- INCOME
- EXPENSE
- TRANSFER
- CONTRIBUTION
- FUND_WITHDRAWAL
- SETTLEMENT
- REFUND
- ADJUSTMENT
- CREDIT_CARD_PAYMENT

ข้อมูลรายการประกอบด้วย:

- Transaction ID
- Transaction Type
- Amount
- Currency
- Category
- Wallet
- Source Wallet
- Destination Wallet
- Created By
- Paid By
- Visibility
- Merchant / Recipient
- Transaction Date
- Description
- Note
- Attachment
- OCR Reference
- Created At
- Updated At
- Deleted At

รองรับการทำงาน:

- เพิ่มรายรับรายจ่าย
- บันทึกเงินสดอย่างรวดเร็ว
- เพิ่มรายการจากสลิป
- บันทึกย้อนหลัง
- แก้ไขรายการของตนเอง
- Soft Delete
- Restore
- ค้นหาข้อมูล
- Filter
- Pagination
- คัดลอกรายการเดิม
- บันทึกรายการโปรด
- แนบรูปหลักฐาน
- ดู Audit History

ค่าเริ่มต้นของรายการใหม่เป็น PERSONAL

หากเปลี่ยนรายการเป็น SHARED ต้องแจ้งให้ผู้ใช้ทราบว่ารายละเอียดและรูปสลิปที่อนุญาตให้แชร์จะสามารถมองเห็นได้ทั้งสองคน

### Module 04 — Bank Slip & OCR

พัฒนาระบบอ่านสลิปธนาคารไทยโดยอัตโนมัติ

รองรับ:

- Upload จาก Gallery
- Upload จาก File Picker
- ถ่ายรูปจากกล้องมือถือ
- รับรูปจาก Web Share Target
- Upload หลายสลิปพร้อมกัน
- Preview รูป
- แสดง OCR Processing Progress

ธนาคารเป้าหมายเบื้องต้น:

- KBank
- SCB
- KTB
- Bangkok Bank
- Krungsri
- TTB
- Government Savings Bank
- ธนาคารอื่นผ่าน Generic Parser

ข้อมูลที่ต้องพยายามอ่าน:

- ชื่อธนาคาร
- จำนวนเงิน
- วันที่
- เวลา
- ชื่อผู้โอน
- ชื่อผู้รับ
- Transaction Reference
- QR Payload

OCR Processing Flow:

1. รับรูปจากผู้ใช้งาน
2. ตรวจสอบ MIME Type และ File Size
3. อ่าน QR Code จากรูปต้นฉบับ
4. ปรับ Contrast และคุณภาพรูปสำหรับ OCR
5. ประมวลผล OCR ด้วย Web Worker
6. ใช้ Bank-specific Parser แยกข้อมูล
7. Normalize จำนวนเงินและวันที่ไทย
8. ตรวจสอบรายการซ้ำ
9. แสดงข้อมูลที่อ่านได้
10. Highlight ข้อมูลที่มีความมั่นใจต่ำ
11. ให้ผู้ใช้แก้ไขหรือกรอกข้อมูลเอง
12. เลือกหมวดหมู่และกระเป๋าเงิน
13. เลือก Personal หรือ Shared
14. กำหนดการหารเงินถ้าจำเป็น
15. ยืนยันและบันทึกข้อมูล
16. จัดเก็บรูปสลิปแบบ Private

### OCR Architecture

สร้าง OCR Adapter Interface เพื่อให้เปลี่ยน OCR Engine ได้ในอนาคต

แยก OCR Engine ออกจาก Slip Parser และ Transaction Business Logic

ใช้ Tesseract.js เป็น Implementation เริ่มต้น โดยรองรับ Thai และ English Language Model

- Lazy Load OCR Library
- Cache OCR Language Model
- Reuse Worker ตามความเหมาะสม
- รองรับการยกเลิก OCR
- ไม่ทำให้ Main Thread ค้าง
- ไม่เริ่ม OCR เมื่อผู้ใช้ยังไม่ได้เลือกรูป
- จำกัดจำนวน Worker เพื่อป้องกันมือถือใช้ Memory มากเกินไป

กรณี OCR อ่านไม่ได้ ต้องไม่ขัดขวางการบันทึกรายการ ให้ผู้ใช้กรอกข้อมูลเองได้ทั้งหมด

ห้ามสมมติว่าข้อมูลที่อ่านจาก QR Code มีจำนวนเงินหรือรายละเอียดครบถ้วนเสมอ

OCR และ QR Parsing ไม่ใช่การตรวจสอบว่าสลิปเป็นของจริงกับธนาคาร

### Duplicate Detection

ตรวจสอบด้วย:

- SHA-256 ของรูปต้นฉบับ
- Bank Code + Transaction Reference
- QR Payload
- Amount + Transaction Date + Merchant สำหรับ Potential Duplicate

ตรวจสอบรายการซ้ำทั้ง Client และ Server ตามความเหมาะสม โดยใช้ Database Constraint สำหรับข้อมูลอ้างอิงที่เชื่อถือได้

การตรวจสอบสลิปซ้ำต้องไม่เปิดเผยรายละเอียดรายการส่วนตัวของอีกคน

กรณีสลิปเดียวกันเป็นหลักฐานของทั้งผู้โอนและผู้รับ ให้มีแนวทางเชื่อมโยงธุรกรรมเดิมแทนการบันทึกเงินเข้าออกซ้ำ

### Module 05 — Category Management

- Default Income Categories
- Default Expense Categories
- Personal Categories
- Shared Categories
- เพิ่มและแก้ไขหมวดหมู่
- กำหนดสีและไอคอน
- รองรับ Subcategory
- Archive หมวดหมู่
- จัดเรียงหมวดหมู่
- แสดงหมวดหมู่ที่ใช้บ่อย

ห้ามลบหมวดหมู่ที่มี Transaction อ้างอิงแบบทำให้ข้อมูลย้อนหลังเสียหาย

### Module 06 — Wallet Management

รองรับ Wallet Type:

- CASH
- BANK_ACCOUNT
- CREDIT_CARD
- E_WALLET
- SHARED_FUND

ความสามารถ:

- สร้างกระเป๋าเงินหลายบัญชี
- ตั้งชื่อบัญชี
- เลือกธนาคาร
- กำหนดยอดเริ่มต้น
- กำหนดสีและไอคอน
- แสดงยอดคงเหลือ
- แสดงประวัติรายการเคลื่อนไหว
- โอนเงินระหว่างบัญชี
- ปรับยอดให้ตรงกับยอดจริง
- Archive Wallet
- แสดงสินทรัพย์และหนี้สินแยกกัน

สำหรับ Credit Card:

- ติดตามยอดหนี้ค้างชำระ
- รองรับวงเงินบัตร
- กำหนดวันตัดรอบ
- กำหนดวันครบกำหนดชำระ
- บันทึกการชำระบัตรเครดิต
- แจ้งเตือนวันครบกำหนด

ไม่ต้องเชื่อมต่อ API ธนาคาร

ไม่ต้องจัดเก็บรหัสผ่านธนาคาร เลขบัตรเครดิตเต็ม หรือ CVV

### Wallet Ledger

ใช้ Ledger-based Balance Calculation

ทุก Transaction ที่กระทบยอดเงินจริงต้องมี Wallet Entry ที่ตรวจสอบย้อนหลังได้

ยอดเงินคงเหลือคำนวณจาก Opening Balance และรายการ Ledger ที่มีผลทั้งหมด

การโอนเงินระหว่างบัญชีต้องบันทึกทั้งต้นทางและปลายทางใน Database Transaction เดียวกัน

หากรายการใดล้มเหลว ต้อง Rollback ทั้งหมด

ห้ามปรับ Balance โดยไม่มี Ledger หรือ Audit Record

### Module 07 — Shared Wallet

พัฒนาระบบเงินกองกลาง

- สร้างกระเป๋าเงินกองกลาง
- สมทบเงินจากบัญชีส่วนตัว
- สมทบเงินสด
- บันทึกรายจ่ายจากกองกลาง
- ถอนเงินออกจากกองกลาง
- แสดงยอดคงเหลือ
- แสดงยอดสมทบของแต่ละคน
- แสดงประวัติการใช้งาน
- กำหนดยอดขั้นต่ำ
- แจ้งเตือนเมื่อยอดต่ำกว่าเกณฑ์

เงินกองกลางเป็นระบบบันทึกข้อมูลทางการเงิน ไม่ใช่ระบบรับฝากหรือโอนเงินจริง

การสมทบเงินกองกลางไม่ถือเป็นรายจ่าย

การถอนเงินกองกลางกลับเข้าสู่บัญชีส่วนตัวไม่ถือเป็นรายรับใหม่

ผู้ใช้งานทั้งสองคนเห็นข้อมูลเงินกองกลาง แต่ไม่สามารถเห็นยอดคงเหลือของบัญชีส่วนตัวที่อีกคนใช้สมทบเงิน

ค่าใช้จ่ายที่จ่ายจากกองกลางต้องไม่สร้างยอดหารเงินซ้ำ

### Module 08 — Shared Expense & Split Bill

รองรับรูปแบบการหาร:

- 50:50
- Custom Percentage
- Custom Amount
- User A รับผิดชอบทั้งหมด
- User B รับผิดชอบทั้งหมด

ความสามารถ:

- กำหนดผู้จ่าย
- กำหนดสัดส่วนการรับผิดชอบ
- ตั้งรูปแบบการหารเริ่มต้น
- คำนวณยอดที่แต่ละคนรับผิดชอบ
- คำนวณยอดคงค้างสุทธิ
- รองรับการชำระคืนบางส่วน
- รองรับการชำระคืนทั้งหมด
- แนบสลิปการชำระคืน
- ดูประวัติการหาร
- ดูยอดหนี้ที่ยังไม่ชำระ
- ส่งคำขอให้เจ้าของรายการแก้ไข
- แจ้งเตือนเมื่อรายการที่เกี่ยวข้องกับยอดหารเปลี่ยนแปลง

ตัวอย่าง:

User A จ่ายค่าอาหาร 1,000 บาท

กำหนด User A รับผิดชอบ 60% และ User B รับผิดชอบ 40%

ระบบต้องคำนวณ:

- User A รับผิดชอบ 600 บาท
- User B รับผิดชอบ 400 บาท
- User B ต้องชำระคืน User A จำนวน 400 บาท

เมื่อ User B ชำระคืน 200 บาท ต้องเหลือยอดคงค้าง 200 บาท

การชำระคืนไม่ถือเป็นรายจ่ายใหม่

ผลรวม Split Amount ต้องเท่ากับ Transaction Amount เสมอ

จัดการเศษสตางค์ด้วยวิธีที่แน่นอนและสามารถตรวจสอบย้อนหลังได้

ยอดคงค้างต้องไม่หายเมื่อขึ้นรอบการเงินใหม่

การแก้ไขหรือลบรายการที่เคยชำระคืนแล้วต้องไม่ทำลายประวัติ Settlement และต้องจัดการยอดคงค้างหรือยอดชำระเกินอย่างถูกต้อง

### Module 09 — Budget Management

- ตั้งงบประมาณส่วนตัว
- ตั้งงบประมาณร่วมกัน
- ตั้งงบแยกตามหมวดหมู่
- ตั้งงบตามรอบการเงิน
- แสดงยอดใช้ไป
- แสดงยอดคงเหลือ
- แสดง Progress Bar
- แจ้งเตือนเมื่อใช้ถึง 80%
- แจ้งเตือนเมื่อใช้ถึงหรือเกิน 100%
- คำนวณงบที่เหลือต่อวัน
- คัดลอกงบประมาณจากรอบก่อนหน้า

งบส่วนตัวต้องนับรายจ่ายส่วนตัวและส่วนที่ตนเองรับผิดชอบจากรายการร่วมกัน

งบร่วมกันต้องนับยอดเต็มของรายการร่วมกัน

ห้ามนำงบส่วนตัวและงบร่วมกันมาบวกเป็นรายจ่ายรวมโดยไม่แยกความหมาย เพราะจะเกิด Double Counting

### Module 10 — Saving Goals

- สร้างเป้าหมายการออมส่วนตัว
- สร้างเป้าหมายการออมร่วมกัน
- กำหนดชื่อและไอคอน
- กำหนดยอดเป้าหมาย
- กำหนดวันที่เป้าหมาย
- เชื่อมกับกระเป๋าเงิน
- บันทึกยอดสมทบ
- แสดง Progress
- คำนวณยอดที่ต้องออมเพิ่ม
- ถอนเงินจากเป้าหมาย
- ดูประวัติการออม
- แจ้งเตือนเมื่อถึงเป้าหมาย

เงินออมที่ยังเป็นสินทรัพย์ของผู้ใช้งานไม่ถือเป็นรายจ่าย

ห้ามนับยอดเงินออมและยอด Wallet ซ้ำกัน

ต้องแยกความหมายระหว่างการจัดสรรเงินในบัญชีเดิมกับการโอนเงินจริงไปยังบัญชีออมเงิน

### Module 11 — Recurring Expense

รองรับค่าใช้จ่ายประจำ:

- ค่าเช่าห้อง
- ค่าน้ำ
- ค่าไฟ
- ค่าอินเทอร์เน็ต
- Subscription
- ค่าผ่อนสินค้า
- ค่าโทรศัพท์
- ค่าใช้จ่ายอื่น ๆ

รองรับ Frequency:

- DAILY
- WEEKLY
- MONTHLY
- YEARLY

ความสามารถ:

- สร้างรายการประจำ
- กำหนดวันครบกำหนด
- กำหนดจำนวนเงินโดยประมาณ
- กำหนดหมวดหมู่
- กำหนดกระเป๋าที่คาดว่าจะใช้
- กำหนด Personal หรือ Shared
- แจ้งเตือนก่อนครบกำหนด
- แจ้งเตือนเมื่อเกินกำหนด
- ยืนยันการชำระ
- แก้ไขยอดจริงก่อนยืนยัน
- แนบสลิป
- ข้ามรอบ
- หยุดชั่วคราว
- ยกเลิก
- ดูประวัติ

สถานะ:

- UPCOMING
- PENDING
- OVERDUE
- PAID
- SKIPPED
- CANCELLED

ห้ามสร้างรายจ่ายจริงโดยอัตโนมัติเมื่อถึงกำหนด

ต้องให้ผู้ใช้งานกดยืนยันก่อนเสมอ

เมื่อยืนยันแล้วให้สร้าง Transaction และ Wallet Ledger อย่างครบถ้วน และป้องกันการยืนยันซ้ำ

### Module 12 — Financial Cycle

ผู้ใช้งานสามารถกำหนดวันเริ่มต้นรอบการเงินเองได้ตั้งแต่วันที่ 1–31

รองรับ:

- รอบการเงินส่วนตัว
- รอบการเงินร่วมกัน
- คำนวณวันเริ่มต้นและวันสิ้นสุด
- ดูรอบย้อนหลัง
- เปรียบเทียบแต่ละรอบ
- รองรับปีอธิกสุรทิน
- รองรับเดือนที่จำนวนวันไม่เท่ากัน

ตัวอย่าง:

ตั้งวันเริ่มรอบเป็นวันที่ 25

รอบการเงินจะเป็นวันที่ 25 ของเดือนนี้ ถึงวันที่ 24 ของเดือนถัดไป

หากตั้งวันที่ 31 แต่เดือนนั้นไม่มีวันที่ 31 ให้ใช้วันสุดท้ายของเดือนเป็นวันเริ่มรอบ

เมื่อเปลี่ยนการตั้งค่ารอบ ต้องไม่เปลี่ยนยอดเงินจริงหรือทำลายประวัติรายการเดิม

ให้บันทึกประวัติการเปลี่ยนรอบการเงิน และกำหนดวันที่มีผล เพื่อให้รายงานย้อนหลังสามารถอ้างอิงรอบเดิมได้

### Module 13 — Report & Analytics

- รายงานรายรับรายจ่ายรายวัน
- รายสัปดาห์
- รายเดือน
- รายปี
- ตามรอบการเงิน
- แยกหมวดหมู่
- แยกกระเป๋าเงิน
- เปรียบเทียบรอบก่อนหน้า
- ค่าใช้จ่ายสูงสุด 10 อันดับ
- ค่าใช้จ่ายเฉลี่ยต่อวัน
- ร้านค้าหรือผู้รับเงินที่จ่ายบ่อย
- รายงานเงินกองกลาง
- รายงานการหารค่าใช้จ่าย
- แนวโน้มสินทรัพย์สุทธิ
- Export CSV
- Export Excel

ใช้ SQL Aggregation สำหรับการคำนวณข้อมูล

รองรับ Drill-down จากกราฟไปยังรายการ Transaction ที่เกี่ยวข้อง

ทุก Report ต้องตรวจสอบ Permission ก่อน Query และก่อนส่ง Response

### Module 14 — Financial Calendar

- แสดงปฏิทินรายรับรายจ่าย
- สลับมุมมองส่วนตัวและร่วมกัน
- แสดงยอดรายจ่ายแต่ละวัน
- แสดงวันครบกำหนดชำระ
- แสดงวันที่มีรายรับ
- แสดง No Spend Day
- กดวันที่เพื่อดูรายการ
- เพิ่ม Transaction จากวันที่เลือกได้ทันที

### Module 15 — Notification

รองรับ In-app Notification และ Web Push Notification

ต้องสามารถแจ้งเตือนบนมือถือแม้ไม่ได้เปิดเว็บไซต์หรือ PWA เมื่ออุปกรณ์และ Browser รองรับ

ประเภทการแจ้งเตือนสำคัญ:

- ค่าใช้จ่ายใกล้ครบกำหนด
- ค่าใช้จ่ายเกินกำหนด
- บัตรเครดิตใกล้ครบกำหนด
- งบประมาณถึง 80%
- งบประมาณถึงหรือเกิน 100%
- เงินกองกลางต่ำกว่าเกณฑ์
- มีคำขอชำระเงินคืน
- รายการร่วมกันเปลี่ยนแปลงและกระทบยอดหาร
- บรรลุเป้าหมายการออม

ค่าเริ่มต้นไม่แจ้งเตือนทุกครั้งที่อีกคนเพิ่มรายจ่ายทั่วไป

ความสามารถเพิ่มเติม:

- Notification Center
- Read / Unread
- Mark All as Read
- Notification Badge
- เปิดปิดแต่ละประเภท
- Quiet Hours
- รองรับหลายอุปกรณ์ต่อผู้ใช้
- ทดสอบส่ง Notification
- Notification Deep Link
- ซ่อนรายละเอียดการเงินบนหน้าจอล็อก
- จัดการ Push Subscription หมดอายุ
- ยกเลิกการผูก Subscription กับบัญชีเมื่อ Logout
- ป้องกัน Notification ซ้ำ

### Notification Architecture

แบ่งเป็น:

1. Event-based Notification

ส่งเมื่อ Business Event เกิดขึ้น เช่น บันทึกรายจ่ายแล้วเกินงบ

2. Scheduled Notification

ใช้ Vercel Cron ตรวจสอบค่าใช้จ่ายประจำและรายการที่ใกล้ครบกำหนด

ออกแบบให้รองรับข้อจำกัด Vercel Hobby โดยตรวจสอบข้อกำหนดล่าสุดก่อนเลือก Schedule

หาก Cron ทำงานได้วันละครั้ง ให้ใช้ Daily Scan และออกแบบระบบไม่พึ่งพาการทำงานตรงนาที

ใช้ CRON_SECRET ป้องกัน Cron Endpoint จากการเรียกโดยไม่ได้รับอนุญาต

Notification ต้องไม่ทำให้ Transaction หลักล้มเหลว

ใช้ Notification Outbox หรือกลไก Retry ที่เหมาะสม เพื่อป้องกันการแจ้งเตือนสูญหายและการส่งซ้ำ

ห้ามสร้าง Background Process แบบทำงานตลอดเวลาบน Vercel

### Module 16 — Smart Features

ใช้ SQL และ Business Logic โดยไม่ต้องใช้ AI API แบบเสียเงิน

- Smart Merchant Mapping
- แนะนำหมวดหมู่อัตโนมัติ
- แนะนำกระเป๋าเงิน
- Favorite Transaction
- Quick Entry
- คัดลอกรายการเดิม
- Potential Duplicate Detection
- วิเคราะห์หมวดหมู่ที่ใช้เงินเพิ่มขึ้นผิดปกติ
- คาดการณ์รายจ่ายเมื่อสิ้นสุดรอบ
- Monthly / Cycle Recap
- Wishlist ส่วนตัวและร่วมกัน

คำแนะนำทุกประเภทต้องไม่เปิดเผยข้อมูลส่วนตัวของอีกคน

การคาดการณ์ต้องแสดงว่าเป็นค่าประมาณ ไม่ใช่ยอดที่จะเกิดขึ้นจริง

### Module 17 — Progressive Web App

พัฒนาให้เป็น PWA ที่ติดตั้งจาก Browser ได้จริง

ไม่ใช่เพียงเว็บไซต์ Responsive

Requirements:

- Web App Manifest
- Custom App Icon ขนาด 192x192
- Custom App Icon ขนาด 512x512
- Maskable Icon
- Apple Touch Icon
- Theme Color
- Background Color
- Standalone Display
- Start URL
- Scope
- Mobile Safe Area
- Service Worker
- Install Prompt
- Update Notification
- Offline Indicator
- Offline Draft
- Push Notification
- Notification Deep Link
- Share Target

Android:

- ติดตั้งผ่าน Chrome
- รองรับ beforeinstallprompt เมื่อ Browser อนุญาต
- มีปุ่มติดตั้งภายในเว็บไซต์
- เปิดแบบ Standalone

iOS:

- รองรับ Add to Home Screen
- แสดงคำแนะนำการติดตั้งผ่าน Safari
- รองรับ Web Push บนอุปกรณ์และ iOS ที่รองรับ
- ไม่สร้างปุ่มติดตั้งที่เรียก Native Prompt ไม่ได้

Desktop:

- รองรับการติดตั้งบน Browser ที่รองรับ PWA

### Offline Strategy

- Cache เฉพาะ Static Assets และ App Shell ที่ไม่มีข้อมูลส่วนตัว
- ไม่ Cache API Response ทางการเงินแบบทั่วไป
- ไม่ Cache รูปสลิปส่วนตัวใน Service Worker
- ใช้ IndexedDB สำหรับบันทึกร่างรายการ
- แยก Offline Draft ตาม User ID
- ให้ผู้ใช้ยืนยันก่อน Sync เมื่อกลับมา Online
- ใช้ Idempotency Key ป้องกัน Sync ซ้ำ
- ล้างข้อมูลส่วนตัวบนเครื่องเมื่อ Logout ตามนโยบายที่กำหนด
- ไม่แสดงข้อมูลของบัญชีก่อนหน้าเมื่อเปลี่ยนผู้ใช้งาน

### Share Target

รองรับการแชร์รูปสลิปจากแอปธนาคารหรือ Gallery เข้า PWA เมื่อแพลตฟอร์มรองรับ

Flow:

โอนเงิน → แชร์สลิป → เปิด Couple Wallet → OCR → ตรวจสอบข้อมูล → บันทึก

กรณีแพลตฟอร์มไม่รองรับ Share Target ต้องสามารถ Upload จาก Gallery ได้ตามปกติ

### Module 18 — Settings & Security

- Light Mode
- Dark Mode
- System Theme
- Profile
- ตั้งชื่อพื้นที่การเงินร่วมกัน
- ตั้งค่า Visibility เริ่มต้น
- ตั้งค่ารอบการเงิน
- ตั้งค่าการหารเงินเริ่มต้น
- ตั้งค่าการแจ้งเตือน
- จัดการอุปกรณ์ที่รับ Push
- Export ข้อมูล
- Audit History
- Trash / Restore
- ทดสอบ Notification
- ตรวจสอบพื้นที่จัดเก็บสลิป
- Logout

สามารถเพิ่ม App Lock ด้วย PIN หรือ Passkey หากสามารถทำได้อย่างปลอดภัยและไม่เพิ่มความซับซ้อนเกินความจำเป็น

App Lock ไม่สามารถใช้แทน Server-side Authentication หรือ Authorization ได้

---

## 7. Database Design

ใช้ Neon PostgreSQL และ Drizzle ORM

ออกแบบ Relational Database ให้รองรับ Business Logic ทั้งหมด

Entity เบื้องต้น:

- users
- accounts
- households
- household_members
- wallets
- wallet_entries
- transactions
- transaction_splits
- settlements
- settlement_allocations
- categories
- attachments
- budgets
- savings_goals
- savings_contributions
- recurring_templates
- recurring_occurrences
- financial_cycles
- merchant_rules
- favorite_transactions
- notifications
- notification_preferences
- push_subscriptions
- notification_outbox
- change_requests
- audit_logs
- wishlists
- idempotency_keys

สามารถเพิ่มหรือลด Table ตามความเหมาะสม แต่ต้องรองรับ Requirement ครบถ้วน

### Database Rules

- ใช้ UUID สำหรับ Primary Key ตามความเหมาะสม
- ใช้ NUMERIC สำหรับข้อมูลจำนวนเงิน
- ห้ามใช้ FLOAT หรือ DOUBLE สำหรับการคำนวณเงิน
- ใช้ Decimal Arithmetic หรือ Integer Satang ใน Application Layer
- ใช้ TIMESTAMPTZ สำหรับวันเวลา
- แสดงผลตาม Asia/Bangkok
- ใช้ Foreign Key
- ใช้ Unique Constraint
- ใช้ Check Constraint
- ใช้ Database Index
- รองรับ Soft Delete
- รองรับ Audit History
- รองรับ Concurrent Transactions
- รองรับ Atomic Transaction
- รองรับ Idempotency

เลือก Neon Driver ที่รองรับรูปแบบ Database Transaction ที่ใช้จริง โดยเฉพาะ Interactive Transaction และ Row Lock หาก Implementation ต้องการ

ห้ามสมมติว่า Driver ทุกชนิดรองรับ Transaction รูปแบบเดียวกัน

สร้าง Index ตาม Query Pattern จริง เช่น:

- household_id
- owner_id
- created_by
- visibility
- wallet_id
- transaction_date
- category_id
- transaction_type
- transaction_reference
- deleted_at

ใช้ Composite Index หรือ Partial Index เมื่อเหมาะสม

จัดทำ:

- Database Schema
- ER Diagram ใน Mermaid
- Migration Files
- Seed Script
- Database Constraints
- Database Documentation

ห้ามใช้คำสั่งที่ลบหรือ Reset Production Database โดยอัตโนมัติ

---

## 8. Financial Business Rules

กฎต่อไปนี้มีความสำคัญสูงสุด

1. จำนวนเงินของรายการทั่วไปต้องมากกว่า 0
2. ผลรวม Split Amount ต้องเท่ากับ Transaction Amount
3. การโอนระหว่างบัญชีไม่ใช่รายรับหรือรายจ่าย
4. การสมทบเงินกองกลางไม่ใช่รายจ่าย
5. การถอนเงินกองกลางไม่ใช่รายรับใหม่
6. Settlement ไม่ใช่รายจ่ายใหม่
7. เงินออมที่ยังเป็นสินทรัพย์ไม่ใช่รายจ่าย
8. การจ่ายจากกองกลางไม่สร้าง Split Debt
9. การรูดบัตรเครดิตถือเป็นรายจ่ายและเพิ่มหนี้บัตร
10. การจ่ายยอดบัตรเครดิตลดหนี้ ไม่ใช่รายจ่ายใหม่
11. Refund ต้องเชื่อมโยงกับ Transaction ต้นทาง
12. Refund ต้องไม่เกินยอดที่สามารถคืนได้
13. Soft-deleted Transaction ต้องไม่มีผลต่อยอดคำนวณ
14. Restore ต้องคืนผลทางการเงินอย่างถูกต้อง
15. การแก้ไขรายการต้องปรับ Ledger, Budget และ Report ให้สอดคล้องกัน
16. การแก้ไขรายการที่มี Settlement ต้องรักษาประวัติการชำระเดิม
17. ค่าใช้จ่ายประจำต้องได้รับการยืนยันก่อนสร้างรายจ่ายจริง
18. ห้ามบันทึกธุรกรรมซ้ำเมื่อกดปุ่มหลายครั้ง
19. การโอนเงินต้องสำเร็จทั้งต้นทางและปลายทาง หรือ Rollback ทั้งหมด
20. ผู้ใช้แก้ไขและลบได้เฉพาะรายการที่ตนเองสร้าง
21. ผู้ใช้ไม่สามารถเห็นยอดบัญชีส่วนตัวของอีกคน
22. รูปสลิปต้องได้รับการป้องกันตาม Visibility ของรายการ
23. การเปลี่ยนรอบการเงินต้องไม่กระทบยอดเงินจริง
24. ยอดหนี้คงค้างต้องยกไปยังรอบถัดไป
25. การปรับยอดกระเป๋าต้องมีเหตุผลและ Audit Record
26. ป้องกันยอดซ้ำระหว่าง Wallet, Saving Goal, Shared Expense และ Settlement

ให้สร้าง Financial Calculation Service เป็น Single Source of Truth เพื่อให้ Dashboard, Wallet, Budget และ Report ใช้กฎคำนวณชุดเดียวกัน

แยกความหมายของ:

- Cash Flow: เงินเข้าออกจริง
- Expense: ค่าใช้จ่ายที่เกิดขึ้น
- Expense Responsibility: ส่วนที่แต่ละคนรับผิดชอบ
- Outstanding Settlement: ยอดที่ยังต้องชำระคืน
- Asset Balance: ยอดสินทรัพย์
- Liability Balance: ยอดหนี้สิน

ห้ามนำค่าที่มีความหมายต่างกันมารวมโดยไม่มีการกำหนดหลักการอย่างชัดเจน

---

## 9. File Storage

ใช้ Vercel Blob Private เป็น Storage Provider เริ่มต้น

Requirement:

- เก็บรูปสลิปทุกใบที่ผู้ใช้ยืนยันบันทึก
- เก็บรูปต้นฉบับหรือสำเนาที่รักษารายละเอียดหลักฐานได้อย่างเหมาะสม
- รองรับ Thumbnail
- รองรับการเปิดดูย้อนหลัง
- รองรับดาวน์โหลดตามสิทธิ์
- ตรวจสอบ MIME Type จากเนื้อหาไฟล์
- จำกัด File Size
- ป้องกันการ Upload File ที่เป็นอันตราย
- เก็บ File Hash
- เก็บ Metadata ลง Neon
- ไม่จัดเก็บ Base64 ลง Database
- ไม่เปิด Public URL สำหรับรูปส่วนตัว

ข้อมูล Metadata:

- attachment_id
- transaction_id
- uploaded_by
- storage_path
- original_filename
- content_type
- file_size
- sha256_hash
- visibility
- created_at

สร้าง Storage Adapter เพื่อให้เปลี่ยน Storage Provider ได้ในอนาคต

ให้ตรวจสอบสิทธิ์ก่อนส่ง File Content หรือสร้าง URL สำหรับเข้าถึงไฟล์

สำหรับรายการ Shared ให้ป้องกันการเปิดเผยข้อมูลในสลิปที่ไม่จำเป็น โดยสามารถแชร์รูปที่ปิดบังข้อมูลบางส่วน ขณะที่เก็บต้นฉบับแบบ Private สำหรับเจ้าของ

จัดการ Orphan Files หาก Upload สำเร็จแต่ Database Transaction ล้มเหลว

ห้ามลบรูปที่ยังถูกอ้างอิงอยู่

ต้องมี Storage Usage Indicator และแจ้งเตือนเมื่อพื้นที่ใกล้ถึงโควตาฟรี

ห้ามลบรูปสลิปเก่าอัตโนมัติเพียงเพื่อประหยัดพื้นที่โดยไม่ได้รับการยืนยันจากผู้ใช้

---

## 10. UI/UX Design Requirements

ต้องออกแบบ UI ให้มีความสวยงาม ทันสมัย มีเอกลักษณ์ และให้ความรู้สึกเหมือน Mobile Finance Application ระดับ Premium

ห้ามใช้หน้าตา Admin Dashboard Template แบบทั่วไป

### Design Concept

Modern Minimal Finance + Couple Lifestyle

Mood:

- อบอุ่น
- เรียบง่าย
- เป็นส่วนตัว
- สบายตา
- ดูน่าเชื่อถือ
- ไม่เหมือนระบบบัญชีองค์กร

### Color Palette

- Primary: Deep Sage Green
- Secondary: Dusty Rose
- Background: Warm Cream
- Surface: Soft White
- Income: Emerald Green
- Expense: Soft Red
- Warning: Amber

สร้าง Design Tokens ผ่าน CSS Variables

รองรับ Dark Mode โดยออกแบบสีให้เหมาะสม ไม่ใช่เพียง Invert Color

### Visual Style

- Rounded Cards
- Clean Typography
- Financial Number ที่อ่านง่าย
- Subtle Shadow
- Consistent Spacing
- Smooth Micro-interaction
- Skeleton Loading
- Empty State ที่ออกแบบอย่างตั้งใจ
- Error State ที่เข้าใจง่าย
- Toast Notification
- Bottom Sheet บนมือถือ
- Accessible Dialog
- Segmented Control สำหรับ Personal / Shared

ไม่ใช้ Gradient หรือ Glassmorphism มากเกินความจำเป็น

### Navigation

Mobile ใช้ Bottom Navigation จำนวน 5 เมนู

1. หน้าหลัก
2. รายการ
3. บันทึก
4. สถิติ
5. เพิ่มเติม

ปุ่มบันทึกตรงกลางต้องโดดเด่นและเข้าถึงง่าย

Desktop ใช้ Sidebar หรือ Navigation ที่เหมาะสมกับพื้นที่หน้าจอ

### Quick Entry

เมื่อกดปุ่มเพิ่มรายการ ให้เลือกได้ทันที:

- อัปโหลดสลิป
- บันทึกเงินสด
- เพิ่มรายรับ
- โอนระหว่างบัญชี
- สมทบเงินกองกลาง
- ชำระเงินคืน

หน้าเพิ่มรายจ่ายต้องลดจำนวนการกรอกข้อมูลให้เหลือน้อยที่สุด

จดจำหมวดหมู่ กระเป๋าเงิน และค่าที่ผู้ใช้เลือกบ่อย โดยไม่ใช้ข้อมูลของอีกคน

ใช้ Numeric Keyboard บนมือถือสำหรับกรอกจำนวนเงิน

รองรับ Touch Target ที่เหมาะสม และ Safe Area สำหรับอุปกรณ์ที่มี Notch หรือ Home Indicator

### UX Target

- บันทึกรายจ่ายเงินสดภายในประมาณ 5–10 วินาที
- เพิ่มรายการจากสลิปโดยไม่ต้องกรอกข้อมูลซ้ำหาก OCR อ่านสำเร็จ
- เปิดหน้า Dashboard ได้รวดเร็ว
- เปลี่ยนหน้าด้วย Transition ที่ลื่นไหล
- ไม่แสดง Layout Shift ที่รบกวนผู้ใช้งาน
- ไม่ปิด Form หรือทำข้อมูลสูญหายเมื่อเกิด Error

รองรับ Accessibility และ prefers-reduced-motion

---

## 11. Performance Optimization

เป้าหมายคือกดแล้วตอบสนองรวดเร็วที่สุดเท่าที่ Architecture แบบ Serverless รองรับ

Requirements:

- ใช้ React Server Components ตามความเหมาะสม
- ลด Client Components ที่ไม่จำเป็น
- ใช้ Suspense และ Streaming ตามความเหมาะสม
- Lazy Load OCR
- Lazy Load Chart ที่มีขนาดใหญ่
- Dynamic Import
- Route-level Loading State
- Optimistic Update
- ป้องกันการ Submit ซ้ำ
- Debounce Search
- Pagination
- SQL Aggregation
- Database Index
- เลือกเฉพาะ Column ที่จำเป็น
- ป้องกัน N+1 Query
- ลด Network Request ที่ไม่จำเป็น
- Reuse Database Connection ตามแนวทาง Neon และ Vercel
- เลือก Region ของ Vercel และ Neon ให้ใกล้กัน
- Optimize Font
- Optimize Image
- ลด Bundle Size
- ป้องกัน Memory Leak ของ OCR Worker
- ไม่ใช้ Polling ความถี่สูงโดยไม่จำเป็น

ห้ามใช้ Shared Cache สำหรับข้อมูลการเงินที่อาจทำให้ข้อมูลข้าม User

การทำ Optimistic Update ต้องรองรับ Rollback เมื่อ Backend บันทึกไม่สำเร็จ และไม่แสดงยอดเงินชั่วคราวเป็นยอดที่ยืนยันแล้ว

เป้าหมาย Performance:

- Dashboard โหลดภายในประมาณ 1–2 วินาทีในสภาพแวดล้อมปกติ
- การตอบสนอง UI ต้องเกิดทันทีเมื่อผู้ใช้กด
- OCR ต้องไม่ทำให้ Main Thread ค้าง

ให้วัด Performance จริงหลังพัฒนา และระบุข้อจำกัดของ Cold Start, Network Latency และอุปกรณ์มือถือ

---

## 12. Security Requirements

เนื่องจากระบบจัดเก็บข้อมูลการเงินและสลิปธนาคาร ต้องให้ความสำคัญกับ Security และ Privacy

- HTTPS
- Secure Session Cookie
- HttpOnly Cookie ตามความเหมาะสม
- CSRF Protection
- XSS Protection
- SQL Injection Prevention
- Input Validation ด้วย Zod
- Server-side Authorization
- Object-level Authorization
- Rate Limiting สำหรับ Endpoint สำคัญตามความเหมาะสม
- Secure File Upload
- Private Image Storage
- Security Headers
- Content Security Policy ที่รองรับ OCR Worker อย่างปลอดภัย
- ป้องกัน IDOR
- ป้องกัน Mass Assignment
- ตรวจสอบ Google Account Allowlist
- ตรวจสอบทุก Transaction และ Wallet Ownership
- ตรวจสอบทุก Attachment Request
- ตรวจสอบทุก Export Request
- ป้องกัน Open Redirect
- ป้องกัน Cron Endpoint ที่ไม่ได้รับอนุญาต
- ไม่ส่ง Secret Key ไป Client
- ไม่ Log ข้อมูลสลิปหรือข้อมูลการเงินที่ไม่จำเป็น

ข้อมูล Personal และ Shared ต้องถูก Scope ตั้งแต่ Database Query ไม่ใช่ดึงข้อมูลทั้งหมดแล้วค่อยกรองบน Frontend

ใช้หลัก Deny by Default

ตรวจสอบ Authorization ทั้งใน Server Actions และ Route Handlers

อย่าเชื่อถือ User ID, Wallet ID, Owner ID หรือ Household ID ที่ส่งมาจาก Client โดยไม่ตรวจสอบสิทธิ์

---

## 13. API Design

ใช้ Next.js Route Handlers และ Server Actions ตามความเหมาะสม

สร้าง API หรือ Application Service ครอบคลุม:

- Authentication
- Profile
- Dashboard
- Transactions
- Categories
- Wallets
- Transfers
- Shared Fund
- Split Bill
- Settlements
- Budgets
- Savings
- Recurring Expenses
- Financial Cycles
- Reports
- Calendar
- Attachments
- Notifications
- Push Subscriptions
- OCR Duplicate Check
- Settings
- Export
- Cron

กำหนด Response Format ให้สม่ำเสมอ

รองรับ Error Code:

- UNAUTHORIZED
- FORBIDDEN
- NOT_FOUND
- VALIDATION_ERROR
- DUPLICATE_TRANSACTION
- INSUFFICIENT_BALANCE
- CONFLICT
- STORAGE_QUOTA_EXCEEDED
- RATE_LIMITED
- INTERNAL_SERVER_ERROR

ข้อความที่ผู้ใช้งานเห็นต้องเป็นภาษาไทย

ห้ามส่ง Stack Trace หรือ Database Error โดยตรงให้ Client

---

## 14. Environment Variables

สร้าง `.env.example` พร้อมคำอธิบายตัวแปรแต่ละตัว

ตัวอย่าง:

```env
# Application
APP_NAME="Couple Wallet"
APP_URL=
NEXT_PUBLIC_APP_URL=
APP_TIMEZONE="Asia/Bangkok"

# Neon PostgreSQL
DATABASE_URL=
DATABASE_URL_UNPOOLED=

# Authentication
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
ALLOWED_GOOGLE_EMAILS=

# File Storage
BLOB_READ_WRITE_TOKEN=

# Web Push
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=

# Cron
CRON_SECRET=
```

ALLOWED_GOOGLE_EMAILS รองรับ Google Email จำนวน 2 บัญชี โดยอ่านค่าจาก Environment Variable ฝั่ง Server

ตรวจสอบ Environment Variables ด้วย Schema Validation

เลือกชื่อตัวแปรให้สอดคล้องกับ Library Version ที่ใช้งานจริง

ห้าม Hardcode Credential

ห้าม Commit `.env` หรือ Secret ลง Git

ห้ามสร้าง Credential ปลอมแล้วอ้างว่าระบบเชื่อมต่อบริการภายนอกสำเร็จ

---

## 15. CI/CD & Deployment

ใช้ GitHub และ Vercel

Branch Strategy:

- dev: Development Branch
- prd: Production Branch

Workflow:

1. Developer Push Code เข้า dev
2. GitHub Actions ตรวจสอบ Code
3. Vercel สร้าง Preview Deployment ตาม Configuration
4. Pull Request จาก dev ไป prd
5. Run Automated Tests
6. Merge เข้า prd
7. Deploy Production บน Vercel อัตโนมัติ

CI Pipeline ต้องประกอบด้วย:

- Bun Install แบบ Frozen Lockfile
- ESLint
- Type Check
- Unit Test
- Build
- Integration Test และ E2E Test ในสภาพแวดล้อมที่รองรับ

แยก Development และ Production Environment Variables

แยก Neon Development Database และ Production Database

ใช้ Migration Strategy ที่ปลอดภัย

Production Migration ต้องไม่ใช้ Database Reset หรือ Destructive Schema Push อัตโนมัติ

ป้องกัน Migration รันพร้อมกันหลาย Deployment

จัดทำ `vercel.json` สำหรับ Configuration ที่จำเป็น เช่น Cron Jobs

ตรวจสอบข้อจำกัดของ Vercel Hobby และ Neon Free Tier ล่าสุดจาก Official Documentation

หากบริการใดต้องใช้ Paid Plan หรือข้อมูลบัตรเครดิต ให้ระบุข้อจำกัดและเสนอทางเลือกฟรีก่อน ห้ามเปิดใช้งาน Paid Service โดยอัตโนมัติ

---

## 16. Testing Requirements

### Unit Tests

ต้องครอบคลุม:

- Money Calculation
- Decimal Precision
- Wallet Balance
- Income
- Expense
- Transfer
- Contribution
- Fund Withdrawal
- Refund
- Credit Card Payment
- Split Bill
- Split Rounding
- Partial Settlement
- Full Settlement
- Budget Calculation
- Saving Goal Calculation
- Financial Cycle
- เดือนกุมภาพันธ์
- Leap Year
- รอบวันที่ 29, 30 และ 31
- Duplicate Detection
- Recurring Expense

### Integration Tests

ต้องทดสอบ:

- Create Transaction + Ledger
- Update Transaction
- Delete Transaction
- Restore Transaction
- Atomic Wallet Transfer
- Transaction Rollback
- Duplicate Submission
- Concurrent Transactions
- Recurring Payment Confirmation
- Settlement
- Attachment Authorization
- Notification Deduplication

### Permission Tests

สร้างผู้ใช้งานทดสอบ 2 คน

ตรวจสอบว่า:

- User A ไม่สามารถอ่าน Personal Transaction ของ User B
- User A ไม่สามารถดู Wallet Balance ของ User B
- User A ไม่สามารถดาวน์โหลดสลิปส่วนตัวของ User B
- ทั้งสองคนอ่าน Shared Transaction ได้
- User A ไม่สามารถแก้ไข Shared Transaction ที่ User B สร้าง
- Export ไม่เปิดเผยข้อมูลที่ไม่มีสิทธิ์
- Notification ไม่ส่งข้อมูลส่วนตัวผิดคน
- การแก้ไข URL หรือ Resource ID ไม่สามารถข้าม Permission ได้

### E2E Tests

- Google Login หรือ Test Authentication ที่แยกจาก Production อย่างปลอดภัย
- เพิ่มรายจ่ายเงินสด
- เพิ่มรายการจากสลิปทดสอบ
- สร้าง Wallet
- โอนเงิน
- สมทบเงินกองกลาง
- หารค่าใช้จ่าย
- ชำระเงินคืน
- ตั้ง Budget
- สร้าง Saving Goal
- ยืนยันค่าใช้จ่ายประจำ
- Dashboard Update
- Notification Settings
- PWA Manifest และ Service Worker

สำหรับ PWA Installation และ Push Notification ให้จัดทำ Manual Device Test Checklist สำหรับ Android และ iOS ด้วย

ห้ามอ้างว่า Test ผ่านหากยังไม่ได้ Execute จริง

---

## 17. Definition of Done

ระบบจะถือว่าพร้อมใช้งานเมื่อ:

- ผู้ใช้งาน Google Account ที่อนุญาตสามารถ Login ได้
- บุคคลภายนอกไม่สามารถเข้าถึงระบบ
- ทั้งสองคนสามารถบันทึกรายรับรายจ่ายได้จริง
- ข้อมูลถูกบันทึกลง Neon
- Wallet Balance คำนวณถูกต้อง
- เงินกองกลางทำงานถูกต้อง
- Split Bill คำนวณได้หลายรูปแบบ
- Settlement ไม่ถูกนับเป็นรายจ่ายซ้ำ
- OCR สามารถทดลองอ่านสลิปจริงได้
- ผู้ใช้แก้ไขข้อมูล OCR ก่อนบันทึกได้
- รูปสลิปถูกจัดเก็บแบบ Private
- Dashboard และ Report ใช้ข้อมูลจริง
- Permission ไม่เปิดเผยข้อมูลข้ามผู้ใช้
- Budget และ Saving Goal ทำงานได้
- Recurring Expense ต้องยืนยันก่อนบันทึก
- Financial Cycle ทำงานถูกต้อง
- Notification Center ทำงานได้
- Web Push พร้อมตั้งค่าและทดสอบบนมือถือ
- PWA พร้อมติดตั้งบน Browser ที่รองรับ
- UI Responsive
- Dark Mode ทำงานทุกหน้าจอ
- ไม่มี Critical TypeScript Error
- Production Build สำเร็จ
- Test สำคัญผ่าน
- Database Migration พร้อมใช้งาน
- มี Documentation ครบถ้วน
- พร้อม Deploy บน Vercel เมื่อกำหนด Credential จริงแล้ว

---

## 18. Documentation & Deliverables

ต้องส่งมอบ Source Code และเอกสารดังต่อไปนี้

- README.md
- .env.example
- docs/ARCHITECTURE.md
- docs/REQUIREMENTS.md
- docs/DATABASE.md
- docs/ERD.md
- docs/API.md
- docs/BUSINESS_RULES.md
- docs/SECURITY.md
- docs/OCR.md
- docs/PWA.md
- docs/NOTIFICATION.md
- docs/DEPLOYMENT.md
- docs/TESTING.md
- docs/USER_GUIDE.md
- docs/REQUIREMENT_TRACEABILITY.md

README ต้องอธิบาย:

- วิธีติดตั้ง Bun
- วิธี Install Dependencies
- วิธีสร้าง Neon Database
- วิธีตั้งค่า Google OAuth
- วิธีตั้งค่า Google Account Allowlist
- วิธีสร้าง Auth Secret
- วิธีตั้งค่า Vercel Blob Private
- วิธีสร้าง VAPID Keys
- วิธีตั้งค่า Environment Variables
- วิธี Run Migration
- วิธี Seed Database
- วิธี Run Local
- วิธี Run Tests
- วิธี Build Production
- วิธี Deploy Vercel
- วิธีตั้ง Production Branch เป็น prd
- วิธีติดตั้ง PWA บน Android
- วิธีติดตั้ง PWA บน iPhone
- วิธีเปิด Web Push Notification
- วิธีสำรองข้อมูล

Requirement Traceability ต้องระบุว่าแต่ละ Requirement ถูก Implement ใน Module หรือ File ใด และมี Test ใดรองรับ

---

## 19. Development Instructions

ให้เริ่มจากตรวจสอบ Repository ปัจจุบัน จากนั้นจัดทำ Implementation Plan ภายในโปรเจกต์และลงมือพัฒนาจริง

ไม่ต้องหยุดหลังจากสร้าง Project Structure หรือออกแบบ Database

ให้ดำเนินการต่อจนได้ระบบที่สามารถ Run และทดสอบได้จริงตาม Requirement ทั้งหมด

หากยังไม่มี Credential ของบริการภายนอก ให้พัฒนา Integration และ Configuration ให้ครบถ้วน พร้อมระบุขั้นตอนที่ผู้ใช้งานต้องดำเนินการเอง

ห้ามสร้าง Mock Service ที่ทำให้ผู้ใช้เข้าใจว่าเชื่อมต่อบริการจริงแล้ว

สามารถใช้ Mock เฉพาะ Automated Test และ Development Fixture ที่แยกออกจาก Production

หาก Requirement ขัดแย้งกัน ให้ยึดลำดับความสำคัญดังนี้:

1. Security & Privacy
2. Financial Data Integrity
3. Functional Correctness
4. User Experience
5. Performance
6. Maintainability
7. Visual Enhancement

หากพบข้อจำกัดทางเทคนิค ให้เลือกวิธีแก้ที่ปลอดภัยและเหมาะสมที่สุด โดยไม่เพิ่ม Paid Infrastructure โดยไม่จำเป็น

ห้ามตัด Requirement ออกโดยไม่แจ้ง

หลังพัฒนาเสร็จ ให้สรุป:

- สิ่งที่ Implement แล้ว
- สิ่งที่ยังไม่สมบูรณ์
- โครงสร้างโปรเจกต์
- Database Schema
- Business Logic สำคัญ
- ผล Build
- ผล Test ที่ Execute จริง
- Security Considerations
- Performance Considerations
- ข้อจำกัดของ OCR
- ข้อจำกัดของ PWA ในแต่ละแพลตฟอร์ม
- ข้อจำกัด Free Tier
- Environment Variables ที่ต้องตั้งค่า
- ขั้นตอน Deploy
- ขั้นตอนทดสอบบนมือถือ
- สิ่งที่ผู้ใช้งานต้องดำเนินการเอง

เป้าหมายสุดท้ายคือ Couple Wallet ที่สามารถใช้งานจริงได้ทุกวัน มี UI สวยงาม ใช้งานง่าย ตอบสนองรวดเร็ว มีความปลอดภัยสูง และคำนวณข้อมูลการเงินได้อย่างถูกต้องสำหรับผู้ใช้งานทั้งสองคน

เริ่มดำเนินการพัฒนาได้ทันที