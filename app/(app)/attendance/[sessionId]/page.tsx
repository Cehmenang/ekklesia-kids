import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { getSessionSheet } from "@/lib/services/attendance";
import { ageFromBirthDate, classForAge } from "@/lib/age-class";
import AttendanceSheet, { type ClassName, type SheetRow } from "./attendance-sheet";
import { childPhotoUrl } from "@/lib/cloudinary-url";
import type { TeacherRow } from "./teacher-attendance-list";
import { listTeachers } from "@/lib/services/teachers";

export const metadata = { title: "Lembar Absen — Sekolah Minggu" };

type PageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ existing?: string }>;
};

async function Content({ params, searchParams }: PageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { sessionId } = await params;
  const { existing } = await searchParams;
  

  const sheet = await getSessionSheet(sessionId);
  if (!sheet) notFound();
    const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const dateKey = sheet.date.toISOString().slice(0, 10);

  const teacherRows: TeacherRow[] = sheet.teacherAttendances
    .map((t) => ({
      id: t.id,
      status: t.status,
      name: t.teacher.name,
      nickname: t.teacher.nickname,
      photo: childPhotoUrl(t.teacher.photoUrl, 80),
      isMe: t.teacher.id === session.user.id,
    }))
    .sort((a, b) => Number(b.isMe) - Number(a.isMe)); // baris guru yang login di atas

  const allTeachers = await listTeachers();
  const roleTeachers = allTeachers
    .filter((t) => t.isActive || t.id === sheet.worshipLeaderId || t.id === sheet.preacherId)
    .map((t) => ({ id: t.id, name: t.name, nickname: t.nickname }));

  const rows: SheetRow[] = sheet.attendances.map((a) => {
    // umur dihitung pada tanggal sesi, bukan hari ini
    const age = ageFromBirthDate(a.child.birthDate.toISOString().slice(0, 10), sheet.date);
    return {
      attendanceId: a.id,
      childId: a.child.id,
      fullName: a.child.fullName,
      nickname: a.child.nickname,
      photoUrl: a.child.photoUrl,
      age,
      className: classForAge(age) as ClassName,
      status: a.status,
    };
  });

  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(sheet.date);

  return (
    <AttendanceSheet
      sessionId={sheet.id}
      dateLabel={dateLabel}
      title={sheet.title}
      serviceType={sheet.serviceType}
      existing={existing === "1"}
      locked={sheet.year.isClosed}
      rows={rows}
      teacherRows={teacherRows}
      upcoming={dateKey > todayKey}
      teachersDefaultOpen={dateKey >= todayKey}
      rolesInitial={{
        worshipLeaderId: sheet.worshipLeaderId ?? "",
        sermonMode: sheet.sermonMode,
        preacherId: sheet.preacherId ?? "",
      }}
      roleTeachers={roleTeachers}
    />
  );
}

export default function SessionAttendancePage(props: PageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content {...props} />
    </Suspense>
  );
}