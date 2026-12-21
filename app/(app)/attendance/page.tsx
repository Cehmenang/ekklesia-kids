import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getAttendanceBook } from "@/lib/services/attendance-book";
import AttendanceBook, { type BookItem } from "./attendance-book";

export const metadata = { title: "Buku Absen — Sekolah Minggu" };

type PageProps = { searchParams: Promise<{ year?: string }> };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function countdownLabel(days: number): string | null {
  if (days <= 0) return null;
  if (days === 1) return "Besok";
  if (days < 14) return `${days} hari lagi`;
  if (days < 56) return `${Math.floor(days / 7)} minggu lagi`;
  return `${Math.round(days / 30.4)} bulan lagi`;
}

async function Content({ searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);

  const { year: yearParam } = await searchParams;
  const year = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : Number(todayKey.slice(0, 4));

  const book = await getAttendanceBook(year);

    const sessions: BookItem[] = book.sessions.map((s) => {
    const daysUntil = Math.round((s.date.getTime() - todayMs) / 86_400_000);
    return {
      id: s.id,
      dateLabel: dateFormat.format(s.date),
      month: s.date.getUTCMonth(),
      isToday: daysUntil === 0,
      daysUntil,
      countdown: countdownLabel(daysUntil),
      title: s.title,
      serviceType: s.serviceType,
      present: s.present,
      total: s.total,
      byClass: s.byClass,
    };
  });

  return <AttendanceBook year={year} years={book.years} closed={book.closed} sessions={sessions} />;
}

export default function AttendanceBookPage(props: PageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content {...props} />
    </Suspense>
  );
}