import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import type { Metadata, Viewport } from "next";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });


export const metadata: Metadata = {
  title: "Ekklesia Kids",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Ekklesia Kids", statusBarStyle: "default" },
  icons: {
    icon: '/Ekklesia192.png',
    apple: '/Ekklesia192.png',
  },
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