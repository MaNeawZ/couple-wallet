"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="offline-page">
      <h1>ยังเปิดพื้นที่นี้ไม่ได้</h1>
      <p>ตรวจสอบการเชื่อมต่อและการตั้งค่าฐานข้อมูล แล้วลองอีกครั้ง</p>
      <button className="button" onClick={reset}>
        ลองอีกครั้ง
      </button>
    </main>
  );
}
