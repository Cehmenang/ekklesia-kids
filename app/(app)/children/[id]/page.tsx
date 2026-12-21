import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { getChildProfile } from "@/lib/services/child-profile";
import { ageFromBirthDate, classForAge } from "@/lib/age-class";
import { buildMonths, buildStreak, type AttendanceEntry } from "@/lib/child-attendance";
import ChildProfile from "./child-profile";

export const metadata = { title: "Profil Anak — Sekolah Minggu" };

type PageProps = { params: Promise<{ id: string }> };

async function Content({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const child = await getChildProfile(id);
  if (!child) notFound();

  const now = new Date();
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
  const age = ageFromBirthDate(child.birthDate.toISOString().slice(0, 10), now);

  const entries: AttendanceEntry[] = child.attendances.map((a) => ({
    dateKey: a.session.date.toISOString().slice(0, 10),
    status: a.status,
  }));

  const { months, initialMonth } = buildMonths(entries, todayKey);

  return (
    <ChildProfile
      child={{
        fullName: child.fullName,
        nickname: child.nickname,
        photoUrl: child.photoUrl,
        isActive: child.isActive,
        age,
        className: classForAge(age),
      }}
      streak={buildStreak(entries, todayKey)}
      months={months}
      initialMonth={initialMonth}
    />
  );
}

export default function ChildProfilePage(props: PageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content {...props} />
    </Suspense>
  );
}