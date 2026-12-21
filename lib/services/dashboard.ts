import { prisma } from "@/lib/prisma";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type Birthday = {
  id: string;
  name: string;
  day: number;
  month: string;
  age: number;
  label: string;
  soon: boolean;
};

export type DashboardData = {
  todayLabel: string;
  childCount: number;
  servedCount: number;
  birthdays: Birthday[];
};

function jakartaToday() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" })
    .format(new Date())
    .split("-")
    .map(Number);
  return { y, m, d };
}

export async function getDashboardData(teacherId: string): Promise<DashboardData> {
  const today = jakartaToday();
  const todayMs = Date.UTC(today.y, today.m - 1, today.d);

  const [childCount, servedCount, children] = await Promise.all([
    prisma.child.count({ where: { isActive: true } }),
    // Kali melayani = jumlah sesi tahun ini yang kehadiran guru ini dicentang PRESENT
    prisma.teacherAttendance.count({
      where: {
        teacherId,
        status: "PRESENT",
        session: { year: { year: today.y } },
      },
    }),
    prisma.child.findMany({
      where: { isActive: true },
      select: { id: true, fullName: true, nickname: true, birthDate: true },
    }),
  ]);

  const birthdays = children
    .map((c) => {
      const month = c.birthDate.getUTCMonth();
      const day = c.birthDate.getUTCDate();
      let year = today.y;
      if (Date.UTC(year, month, day) < todayMs) year += 1;
      const days = Math.round((Date.UTC(year, month, day) - todayMs) / 86_400_000);
      return { c, month, day, days, age: year - c.birthDate.getUTCFullYear() };
    })
    .sort((a, b) => a.days - b.days)
    .slice(0, 3)
    .map(({ c, month, day, days, age }) => ({
      id: c.id,
      name: c.nickname ?? c.fullName,
      day,
      month: MONTHS[month],
      age,
      label: days === 0 ? "Hari ini" : days === 1 ? "Besok" : "",
      soon: days <= 1,
    }));

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return { todayLabel, childCount, servedCount, birthdays };
}