import { prisma } from "@/lib/prisma";
import type { ChildInput } from "@/lib/validations/child";

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

export function findDuplicateChild(fullName: string, birthDate: string) {
  return prisma.child.findFirst({
    where: {
      fullName: { equals: fullName, mode: "insensitive" },
      birthDate: toDate(birthDate),
    },
    select: { id: true },
  });
}

export function createChild(input: ChildInput) {
  return prisma.child.create({
    data: { ...input, birthDate: toDate(input.birthDate) },
    select: { id: true, fullName: true, nickname: true },
  });
}