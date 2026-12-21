import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authConfig } from "./auth.config";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const teacher = await prisma.teacher.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!teacher) return null;
        if (!teacher || !teacher.isActive) return null;

        const ok = await bcrypt.compare(parsed.data.password, teacher.passwordHash);
        if (!ok) return null;

        return { id: teacher.id, name: teacher.name, email: teacher.email };
      },
    }),
  ],
});