import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getChildrenList } from "@/lib/services/children-list";
import { ageFromBirthDate, classForAge } from "@/lib/age-class";
import ChildrenList, { type ChildRow } from "./children-list";
import { childPhotoUrl } from "@/lib/cloudinary-url";

export const metadata = { title: "Data Anak — Sekolah Minggu" };

const birthFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

async function Content() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const children = await getChildrenList();
  const now = new Date();

  const rows: ChildRow[] = children.map((c) => {
    const age = ageFromBirthDate(c.birthDate.toISOString().slice(0, 10), now);
    return {
      id: c.id,
      fullName: c.fullName,
      nickname: c.nickname,
      photoUrl: childPhotoUrl(c.photoUrl, 96),
      isActive: c.isActive,
      age,
      className: classForAge(age),
      birthLabel: birthFormat.format(c.birthDate),
    };
  });

  return <ChildrenList rows={rows} />;
}

export default function ChildrenPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-light-surface" />}>
      <Content />
    </Suspense>
  );
}