import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { nextSundayJakarta } from "@/lib/dates";
import { listTeachers } from "@/lib/services/teachers";
import { childPhotoUrl } from "@/lib/cloudinary-url";
import CreateSessionForm from "./create-session-form";

export const metadata = { title: "Buat Absen — Sekolah Minggu" };

async function Content() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const all = await listTeachers();
  const me = all.find((t) => t.id === session.user.id);

  const teachers = all
    .filter((t) => t.isActive)
    .map((t) => ({
      id: t.id,
      name: t.name,
      nickname: t.nickname,
      photo: childPhotoUrl(t.photoUrl, 80),
    }));

  return (
    <CreateSessionForm
      defaultDate={nextSundayJakarta()}
      teacherName={me?.nickname ?? me?.name ?? "Guru"}
      teachers={teachers}
      currentTeacherId={session.user.id}
    />
  );
}

export default function AddAttendancePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content />
    </Suspense>
  );
}