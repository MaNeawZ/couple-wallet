import Link from "next/link";
export default function Offline() {
  return (
    <main className="offline-page">
      <h1>พักการเชื่อมต่อสักครู่</h1>
      <p>ข้อมูลการเงินของคุณไม่ได้ถูกเก็บในแคชเพื่อความเป็นส่วนตัว</p>
      <p>ร่างที่บันทึกไว้จะยังอยู่บนอุปกรณ์นี้ กลับมาออนไลน์แล้วเข้าสู่ระบบบัญชีเดิมเพื่อยืนยันส่ง</p>
      <Link className="button" href="/">
        ลองเชื่อมต่ออีกครั้ง
      </Link>
    </main>
  );
}
