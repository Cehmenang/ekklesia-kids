import { prisma } from "@/lib/prisma";

export async function getChildrenList() {
  return prisma.child.findMany({
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    select: {
      id: true,
      fullName: true,
      nickname: true,
      photoUrl: true,
      birthDate: true,
      isActive: true,
    },
  });
}