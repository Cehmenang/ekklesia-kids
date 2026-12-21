import { prisma } from "@/lib/prisma";
import { cloudinary } from "@/lib/cloudinary";
import type { TeacherProfileInput } from "@/lib/validations/teacher";

const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

const profileSelect = {
  id: true,
  name: true,
  nickname: true,
  email: true,
  gender: true,
  birthDate: true,
  phone: true,
  photoUrl: true,
  isActive: true,
  createdAt: true,
} as const;

export function getTeacherProfile(id: string) {
  return prisma.teacher.findUnique({ where: { id }, select: profileSelect });
}

export function listTeachers() {
  return prisma.teacher.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: profileSelect,
  });
}

async function destroyPhoto(publicId: string | null | undefined) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Gagal menghapus foto lama nggak boleh menggagalkan simpan profil
  }
}

export async function updateTeacherProfile(
  id: string,
  input: TeacherProfileInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const current = await prisma.teacher.findUnique({
    where: { id },
    select: { photoPublicId: true },
  });
  if (!current) return { ok: false, error: "Akun tidak ditemukan." };

  // Foto: ganti kalau ada foto baru, hapus kalau diminta, selain itu biarkan
  const photo =
    input.photoUrl && input.photoPublicId
      ? { photoUrl: input.photoUrl, photoPublicId: input.photoPublicId }
      : input.removePhoto
        ? { photoUrl: null, photoPublicId: null }
        : {};

  await prisma.teacher.update({
    where: { id },
    data: {
      name: input.name,
      nickname: input.nickname ?? null,
      gender: input.gender ?? null,
      birthDate: input.birthDate ? toDate(input.birthDate) : null,
      phone: input.phone ?? null,
      ...photo,
    },
  });

  if ("photoPublicId" in photo && photo.photoPublicId !== current.photoPublicId) {
    await destroyPhoto(current.photoPublicId);
  }

  return { ok: true };
}

export async function setTeacherActive(
  targetId: string,
  active: boolean,
  actorId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!active && targetId === actorId) {
    return { ok: false, error: "Kamu tidak bisa menonaktifkan akunmu sendiri." };
  }
  await prisma.teacher.update({ where: { id: targetId }, data: { isActive: active } });
  return { ok: true };
}