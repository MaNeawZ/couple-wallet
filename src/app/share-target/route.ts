import { NextResponse } from "next/server";
// Browsers POST multipart content here. Never persist a slip before authenticated review.
export async function POST() {
  return NextResponse.redirect(
    new URL(
      "/?share=unsupported",
      process.env.NEXTAUTH_URL ||
        process.env.APP_URL ||
        "http://localhost:3000",
    ),
    303,
  );
}
