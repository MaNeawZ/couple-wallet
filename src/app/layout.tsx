import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { Providers } from "@/components/providers";
import { Pwa } from "@/components/pwa";
import "./globals.css";
const thai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-thai",
});
export const metadata: Metadata = {
  title: {
    default: "Couple Wallet · กระเป๋าของเรา",
    template: "%s · Couple Wallet",
  },
  description: "ดูแลเงินของฉัน วางแผนอนาคตของเรา",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "กระเป๋าของเรา",
  },
  icons: { apple: "/icons/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#267b67",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className={thai.variable}>
        <Providers>
          <Pwa />
          {children}
        </Providers>
      </body>
    </html>
  );
}
