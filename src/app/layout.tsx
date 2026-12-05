import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tuổi trẻ Tân Thới Hiệp - Hệ thống Điều hành",
  description: "Hệ thống Điều hành Hoạt động Số — Tuổi trẻ Phường Tân Thới Hiệp",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/images/logo-tth.webp",
    apple: "/images/logo-tth.webp",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0056A3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="scroll-smooth">
      <body className={beVietnamPro.className}>{children}</body>
    </html>
  );
}
