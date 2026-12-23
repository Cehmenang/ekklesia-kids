"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import {
  generateSession,
  setAttendanceStatus,
  setManyAttendanceStatus,
  setTeacherAttendanceStatus,
  updateSessionRoles,
} from "@/lib/services/attendance";
import { generateSessionSchema } from "@/lib/validations/session";

const statusEnum = z.enum(["PRESENT", "ABSENT", "PERMITTED"]);

const statusSchema = z.object({
  attendanceId: z.string().min(1),
  status: statusEnum,
});

const bulkStatusSchema = z.object({
  sessionId: z.string().min(1),
  attendanceIds: z.array(z.string().min(1)).min(1).max(500),
  status: statusEnum,
});

const teacherStatusSchema = z.object({
  rowId: z.string().min(1),
  status: statusEnum,
});

export type ActionResult = { ok: true } | { ok: false; error: string };

const rolesSchema = z.object({
  sessionId: z.string().min(1),
  worshipLeaderId: z.string().min(1).nullable(),
  sermonMode: z.enum(["PER_CLASS", "SINGLE"]),
  preacherId: z.string().min(1).nullable(),
});

export async function updateSessionRolesAction(
  input: z.infer<typeof rolesSchema>
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = rolesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };

  const { sessionId, worshipLeaderId, sermonMode, preacherId } = parsed.data;
  const result = await updateSessionRoles(sessionId, {
    worshipLeaderId: worshipLeaderId ?? undefined,
    sermonMode,
    preacherId: preacherId ?? undefined,
  });

  if (result.ok) {
    revalidatePath("/attendance");
    revalidatePath(`/attendance/${sessionId}`);
  }
  return result;
}

export async function generateSessionAction(formData: FormData): Promise<{ error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = generateSessionSchema.safeParse({
    ...Object.fromEntries(formData),
    teacherIds: formData.getAll("teacherIds"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { teacherIds, ...rest } = parsed.data;
  const result = await generateSession({
    ...rest,
    presentTeacherIds: teacherIds,
    teacherId: session.user.id,
  });
  if (!result.ok) return { error: result.error };

  revalidatePath("/");
  revalidatePath("/attendance");
  redirect(`/attendance/${result.sessionId}${result.existing ? "?existing=1" : ""}`);
}

export async function setAttendanceStatusAction(
  input: z.infer<typeof statusSchema>
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };

  const result = await setAttendanceStatus(parsed.data.attendanceId, parsed.data.status, session.user.id);
  if (result.ok) revalidatePath("/attendance");
  return result;
}

export async function setManyAttendanceStatusAction(
  input: z.infer<typeof bulkStatusSchema>
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = bulkStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };

  const { sessionId, attendanceIds, status } = parsed.data;
  const result = await setManyAttendanceStatus(sessionId, attendanceIds, status, session.user.id);
  if (result.ok) revalidatePath("/attendance");
  return result;
}

export async function setTeacherAttendanceStatusAction(
  input: z.infer<typeof teacherStatusSchema>
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = teacherStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };

  const result = await setTeacherAttendanceStatus(parsed.data.rowId, parsed.data.status, session.user.id);
  if (result.ok) {
    revalidatePath("/");
    revalidatePath("/attendance");
  }
  return result;
}