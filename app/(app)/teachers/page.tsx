import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { listTeachers } from "@/lib/services/teachers";
import { ageFromBirthDate } from "@/lib/age-class";
import { childPhotoUrl } from "@/lib/cloudinary-url";
import TeachersView, { type TeacherItem } from "./teachers-view";

export const metadata = { title: "Daftar Guru — Sekolah Minggu" };

const joinedFormat = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function toItem(t: Awaited<ReturnType<typeof listTeachers>>[number]): TeacherItem {
  const birth = t.birthDate ? t.birthDate.toISOString().slice(0, 10) : null;
  const age = birth ? ageFromBirthDate(birth) : null;

  return {
    id: t.id,
    name: t.name,
    nickname: t.nickname,
    email: t.email,
    phone: t.phone,
    gender: t.gender,
    age: age !== null && age >= 0 ? age : null,
    photo: childPhotoUrl(t.photoUrl, 96),
    isActive: t.isActive,
    joined: joinedFormat.format(t.createdAt),
  };
}

async function Content() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const all = await listTeachers();
  const me = all.find((t) => t.id === session.user.id);
  if (!me) redirect("/login");

  return (
    <TeachersView
      me={toItem(me)}
      others={all.filter((t) => t.id !== me.id).map(toItem)}
      total={all.length}
    />
  );
}

export default function TeachersPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content />
    </Suspense>
  );
}