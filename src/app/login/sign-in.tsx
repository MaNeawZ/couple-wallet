"use client";
import { signIn } from "next-auth/react";
export function LoginButton() {
  return (
    <button
      className="button google-button"
      onClick={() => void signIn("google", { callbackUrl: "/" })}
    >
      <span className="google-g">G</span>เข้าสู่ระบบด้วย Google
    </button>
  );
}
