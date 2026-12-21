import { Prisma, ServiceType, type AttendanceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

export async function syncSessionChildren(sessionId: string) {
  const missing = await prisma.child.findMany({
    where: { isActive: true, attendances: { none: { sessionId } } },
    select: { id: true },
  });
  if (missing.length === 0) return;

  await prisma.attendance.createMany({
    data: missing.map((c) => ({ sessionId, childId: c.id, status: "ABSENT" as const })),
    skipDuplicates: true,
  });
}

// BARU: tambahkan baris untuk guru aktif yang belum punya baris di pertemuan ini
export async function syncSessionTeachers(sessionId: string) {
  const missing = await prisma.teacher.findMany({
    where: { isActive: true, teacherAttendances: { none: { sessionId } } },
    select: { id: true },
  });
  if (missing.length === 0) return;

  await prisma.teacherAttendance.createMany({
    data: missing.map((t) => ({ sessionId, teacherId: t.id, status: "ABSENT" as const })),
    skipDuplicates: true,
  });
}

type GenerateResult =
  | { ok: true; sessionId: string; existing: boolean }
  | { ok: false; error: string };

export async function generateSession(input: {
  date: string;
  serviceType: ServiceType;
  title?: string;
  note?: string;
  teacherId: string;
  presentTeacherIds: string[];
}): Promise<GenerateResult> {
  const date = toDate(input.date);
  const existing = await prisma.session.findUnique({ where: { date }, select: { id: true } });
  if (existing) {
    await Promise.all([syncSessionChildren(existing.id), syncSessionTeachers(existing.id)]);
    return { ok: true, sessionId: existing.id, existing: true };
  }

  const yearNumber = date.getUTCFullYear();
  const year = await prisma.year.upsert({
    where: { year: yearNumber },
    update: {},
    create: { year: yearNumber },
  });
  if (year.isClosed) return { ok: false, error: `Tahun ${yearNumber} sudah ditutup.` };

  try {
    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.session.create({
        data: {
          date,
          title: input.title,
          note: input.note,
          serviceType: input.serviceType,
          yearId: year.id,
          createdBy: input.teacherId,
        },
        select: { id: true },
      });

      const children = await tx.child.findMany({ where: { isActive: true }, select: { id: true } });
      await tx.attendance.createMany({
        data: children.map((c) => ({
          sessionId: created.id,
          childId: c.id,
          status: "ABSENT" as const,
        })),
      });

      // BARU: semua guru aktif masuk daftar, pembuat sesi otomatis dianggap hadir
      const presentIds = new Set(input.presentTeacherIds);
      const teachers = await tx.teacher.findMany({ where: { isActive: true }, select: { id: true } });
      await tx.teacherAttendance.createMany({
        data: teachers.map((t) => ({
          sessionId: created.id,
          teacherId: t.id,
          status: presentIds.has(t.id) ? ("PRESENT" as const) : ("ABSENT" as const),
          recordedBy: input.teacherId,
        })),
      });

      return created;
    });

    return { ok: true, sessionId: session.id, existing: false };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const again = await prisma.session.findUnique({ where: { date }, select: { id: true } });
      if (again) return { ok: true, sessionId: again.id, existing: true };
    }
    throw e;
  }
}

export async function listRecentSessions(limit = 8) {
  const sessions = await prisma.session.findMany({
    orderBy: { date: "desc" },
    take: limit,
    select: {
      id: true,
      date: true,
      title: true,
      serviceType: true,
      _count: { select: { attendances: true } },
    },
  });

  const present = await prisma.attendance.groupBy({
    by: ["sessionId"],
    where: { sessionId: { in: sessions.map((s) => s.id) }, status: "PRESENT" },
    _count: { _all: true },
  });
  const presentBySession = new Map(present.map((p) => [p.sessionId, p._count._all]));

  return sessions.map((s) => ({
    id: s.id,
    date: s.date,
    title: s.title,
    serviceType: s.serviceType,
    total: s._count.attendances,
    present: presentBySession.get(s.id) ?? 0,
  }));
}

export async function getSessionSheet(sessionId: string) {
  const exists = await prisma.session.findUnique({ where: { id: sessionId }, select: { id: true } });
  if (!exists) return null;

  // BARU: guru ikut disinkronkan
  await Promise.all([syncSessionChildren(sessionId), syncSessionTeachers(sessionId)]);

  return prisma.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      date: true,
      title: true,
      serviceType: true,
      year: { select: { year: true, isClosed: true } },
      attendances: {
        orderBy: { child: { fullName: "asc" } },
        select: {
          id: true,
          status: true,
          child: {
            select: { id: true, fullName: true, nickname: true, photoUrl: true, birthDate: true },
          },
        },
      },
      // BARU: daftar guru
      teacherAttendances: {
        orderBy: { teacher: { name: "asc" } },
        select: {
          id: true,
          status: true,
          teacher: { select: { id: true, name: true, nickname: true, photoUrl: true } },
        },
      },
    },
  });
}

export async function setAttendanceStatus(
  attendanceId: string,
  status: AttendanceStatus,
  teacherId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const row = await prisma.attendance.findUnique({
    where: { id: attendanceId },
    select: { session: { select: { year: { select: { isClosed: true } } } } },
  });
  if (!row) return { ok: false, error: "Data absensi tidak ditemukan." };
  if (row.session.year.isClosed) {
    return { ok: false, error: "Tahun ini sudah ditutup, absensi tidak bisa diubah." };
  }

  await prisma.attendance.update({
    where: { id: attendanceId },
    data: { status, recordedBy: teacherId },
  });
  return { ok: true };
}

// BARU: centang kehadiran guru
export async function setTeacherAttendanceStatus(
  rowId: string,
  status: AttendanceStatus,
  actorId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const row = await prisma.teacherAttendance.findUnique({
    where: { id: rowId },
    select: { session: { select: { year: { select: { isClosed: true } } } } },
  });
  if (!row) return { ok: false, error: "Data absensi guru tidak ditemukan." };
  if (row.session.year.isClosed) {
    return { ok: false, error: "Tahun ini sudah ditutup, absensi tidak bisa diubah." };
  }

  await prisma.teacherAttendance.update({
    where: { id: rowId },
    data: { status, recordedBy: actorId },
  });
  return { ok: true };
}

export async function setManyAttendanceStatus(
  sessionId: string,
  attendanceIds: string[],
  status: AttendanceStatus,
  teacherId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { year: { select: { isClosed: true } } },
  });
  if (!session) return { ok: false, error: "Sesi tidak ditemukan." };
  if (session.year.isClosed) {
    return { ok: false, error: "Tahun ini sudah ditutup, absensi tidak bisa diubah." };
  }

  await prisma.attendance.updateMany({
    where: { sessionId, id: { in: attendanceIds } },
    data: { status, recordedBy: teacherId },
  });
  return { ok: true };
}