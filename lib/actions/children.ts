"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { childSchema } from "@/lib/validations/child";
import { createChild as createChildRecord, findDuplicateChild } from "@/lib/services/children";

export type CreateChildResult = { ok: true; name: string } | { ok: false; error: string };

export async function createChild(formData: FormData): Promise<CreateChildResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = childSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  if (await findDuplicateChild(parsed.data.fullName, parsed.data.birthDate)) {
    return { ok: false, error: "Anak dengan nama dan tanggal lahir yang sama sudah terdaftar." };
  }

  const child = await createChildRecord(parsed.data);

  revalidatePath("/");
  revalidatePath("/children");

  return { ok: true, name: child.nickname ?? child.fullName };
}