import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDashboardData } from "@/lib/services/dashboard";
import DashboardView from "./dashboard-view";
import { getTeacherProfile } from "@/lib/services/teachers";

export default async function DashboardContent() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const [data, teacher] = await Promise.all([
    getDashboardData(session.user.id),
    getTeacherProfile(session.user.id),
  ]);

  return <DashboardView name={teacher?.nickname ?? teacher?.name ?? "Guru"} {...data} />;
}