import { configured } from "@/lib/env";
import { LoginButton } from "./sign-in";
import { Heart, ShieldCheck, Wallet } from "lucide-react";
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const ready = configured();
  const error = (await searchParams).error;
  return (
    <main className="login-shell">
      <section className="login-story">
        <div className="brand">
          <span className="brand-icon">
            <Heart size={23} />
          </span>
          <span>
            couple wallet<small>พื้นที่เล็ก ๆ ของเราสองคน</small>
          </span>
        </div>
        <div>
          <span className="eyebrow">เงินของฉัน อนาคตของเรา</span>
          <h1>
            เรื่องเงินที่เข้าใจ
            <br />
            กันได้มากขึ้น
          </h1>
          <p>
            เก็บทุกเรื่องราวของการใช้จ่าย
            <br />
            แบ่งปันวันนี้ และวางแผนวันข้างหน้าไปด้วยกัน
          </p>
          <div className="wallet-art">
            <Wallet size={100} />
            <Heart size={46} />
          </div>
        </div>
        <small>สร้างความสบายใจ ทีละรายการ</small>
      </section>
      <section className="login-form">
        <div className="login-card">
          <span className="eyebrow">ยินดีต้อนรับกลับบ้าน</span>
          <h2>กระเป๋าของเรา</h2>
          <p className="muted">เข้าสู่พื้นที่ส่วนตัวสำหรับคุณสองคน</p>
          {ready ? (
            <LoginButton />
          ) : (
            <div className="setup-warning">
              <strong>รอตั้งค่าการเชื่อมต่อ</strong>
              <p>
                เพิ่มค่าฐานข้อมูล Neon, Google OAuth, AUTH_SECRET และอีเมลที่อนุญาต 2
                บัญชีใน .env.local ตาม README ก่อนเข้าสู่ระบบ
              </p>
            </div>
          )}
          {error && (
            <p className="error" role="alert">
              เข้าสู่ระบบไม่สำเร็จ กรุณาใช้บัญชี Google ที่ได้รับอนุญาต หรือตรวจสอบการตั้งค่า
            </p>
          )}
          <div className="privacy-note">
            <ShieldCheck size={19} />
            <span>
              ข้อมูลส่วนตัวเห็นได้เฉพาะคุณ
              <br />
              แชร์เฉพาะเรื่องที่เลือกไว้ร่วมกัน
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
