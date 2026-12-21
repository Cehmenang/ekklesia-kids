import { prisma } from "@/lib/prisma";

export async function getChildProfile(id: string) {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      nickname: true,
      photoUrl: true,
      birthDate: true,
      isActive: true,
      attendances: {
        orderBy: { session: { date: "asc" } },
        select: {
          status: true,
          session: { select: { date: true } },
        },
      },
    },
  });
}