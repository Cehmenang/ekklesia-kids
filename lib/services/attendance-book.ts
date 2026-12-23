import type { ServiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { classForAge, ageFromBirthDate, type ClassName } from "@/lib/age-class";

export type BookSession = {
  id: string;
  date: Date;
  title: string | null;
  serviceType: ServiceType;
  total: number;
  present: number;
  byClass: Record<ClassName, number>;
};

// Semua sesi dalam satu tahun pelayanan, terbaru di atas
export async function getAttendanceBook(year: number) {
  const [yearRows, sessions] = await Promise.all([
    prisma.year.findMany({ orderBy: { year: "desc" }, select: { year: true, isClosed: true } }),
    prisma.session.findMany({
      where: { year: { year } },
      orderBy: { date: "desc" },
      select: {
        id: true,
        date: true,
        title: true,
        serviceType: true,
        attendances: {
          select: { status: true, child: { select: { birthDate: true } } },
        },
      },
    }),
  ]);

  const closed = yearRows.find((y) => y.year === year)?.isClosed ?? false;
  const years = Array.from(new Set([...yearRows.map((y) => y.year), year])).sort((a, b) => b - a);

  const book: BookSession[] = sessions.map((s) => {
    const byClass: Record<ClassName, number> = { Kecil: 0, Sedang: 0, Besar: 0 };
    let present = 0;

    for (const a of s.attendances) {
      if (a.status !== "PRESENT") continue;
      present++;
      const age = ageFromBirthDate(a.child.birthDate.toISOString().slice(0, 10), s.date);
      byClass[classForAge(age)]++;
    }

    return {
      id: s.id,
      date: s.date,
      title: s.title,
      serviceType: s.serviceType,
      total: s.attendances.length,
      present,
      byClass,
    };
  });

  return { years, closed, sessions: book };
}