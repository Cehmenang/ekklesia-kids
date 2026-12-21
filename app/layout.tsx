import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import type { Metadata, Viewport } from "next";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });


export const metadata: Metadata = {
  title: "Sekolah Minggu",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Sekolah Minggu", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#006194" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="bg-light-surface font-body text-light-on-surface antialiased">
        {children}
      </body>
    </html>
  );
}