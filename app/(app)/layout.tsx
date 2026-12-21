import { Suspense } from "react";
import AppNav from "@/components/app-nav";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sekolah Minggu",
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <AppNav />
      </Suspense>
    </>
  );
}
