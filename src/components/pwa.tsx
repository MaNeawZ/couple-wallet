"use client";
import { useEffect, useState } from "react";
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
export function Pwa() {
  const [online, setOnline] = useState(true);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setOnline(navigator.onLine);
    setIos(
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
        !matchMedia("(display-mode: standalone)").matches,
    );
    const on = () => setOnline(true),
      off = () => setOnline(false),
      prompt = (event: Event) => {
        event.preventDefault();
        setInstall(event as InstallEvent);
      };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("beforeinstallprompt", prompt);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then((r) => {
          if (r.waiting) setWaiting(r.waiting);
          r.addEventListener("updatefound", () => {
            r.installing?.addEventListener("statechange", () => {
              if (r.waiting && navigator.serviceWorker.controller)
                setWaiting(r.waiting);
            });
          });
        })
        .catch(() => {});
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("beforeinstallprompt", prompt);
    };
  }, []);
  return (
    <>
      {!online && (
        <div className="notice" role="status">
          คุณกำลังออฟไลน์ บันทึกร่างไว้และยืนยันส่งเมื่อออนไลน์
        </div>
      )}
      {install && (
        <button
          className="install-chip"
          onClick={async () => {
            await install.prompt();
            setInstall(null);
          }}
        >
          ติดตั้งแอป
        </button>
      )}
      {ios && (
        <details className="ios-help">
          <summary>ติดตั้งบน iPhone</summary>เปิดด้วย Safari กดแชร์ แล้วเลือก
          “เพิ่มไปยังหน้าจอโฮม”
        </details>
      )}
      {waiting && (
        <button
          className="install-chip"
          onClick={() => {
            waiting.postMessage("SKIP_WAITING");
            location.reload();
          }}
        >
          มีเวอร์ชันใหม่ · อัปเดตเมื่อบันทึกงานแล้ว
        </button>
      )}
    </>
  );
}
