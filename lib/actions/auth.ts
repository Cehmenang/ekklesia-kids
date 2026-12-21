"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";

export type FormState = { error?: string } | undefined;

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter"),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  inviteCode: z.string().min(1, "Kode undangan wajib diisi"),
});

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { name, email, password, inviteCode } = parsed.data;

  if (inviteCode !== process.env.REGISTER_INVITE_CODE) {
    return { error: "Kode undangan salah" };
  }

  const exists = await prisma.teacher.findUnique({ where: { email } });
  if (exists) return { error: "Email sudah terdaftar" };

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.teacher.create({ data: { name, email, passwordHash } });
  redirect("/login?registered=1");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/",
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: "Email atau password salah" };
    throw error;
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}