"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { teacherProfileSchema } from "@/lib/validations/teacher";
import { setTeacherActive, updateTeacherProfile } from "@/lib/services/teachers";

export type ProfileResult = { ok: true } | { ok: false; error: string };

export async function updateProfileAction(formData: FormData): Promise<ProfileResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = teacherProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const result = await updateTeacherProfile(session.user.id, parsed.data);
  if (!result.ok) return result;

  revalidatePath("/");
  revalidatePath("/teachers");
  revalidatePath("/profile/edit");
  return { ok: true };
}

const activeSchema = z.object({ teacherId: z.string().min(1), active: z.boolean() });

export async function setTeacherActiveAction(
  input: z.infer<typeof activeSchema>
): Promise<ProfileResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = activeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };

  const result = await setTeacherActive(parsed.data.teacherId, parsed.data.active, session.user.id);
  if (result.ok) revalidatePath("/teachers");
  return result;
}