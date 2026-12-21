import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getTeacherProfile } from "@/lib/services/teachers";
import EditProfileForm from "./edit-profile-form";

export const metadata = { title: "Edit Profil — Sekolah Minggu" };

async function Content() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const teacher = await getTeacherProfile(session.user.id);
  if (!teacher) redirect("/login");

  return (
    <EditProfileForm
      initial={{
        name: teacher.name,
        nickname: teacher.nickname ?? "",
        email: teacher.email,
        gender: teacher.gender,
        birthDate: teacher.birthDate ? teacher.birthDate.toISOString().slice(0, 10) : "",
        phone: teacher.phone ?? "",
        photoUrl: teacher.photoUrl,
      }}
    />
  );
}

export default function EditProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content />
    </Suspense>
  );
}