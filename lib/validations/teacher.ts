import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const optionalText = (max: number) =>
  z.preprocess(blank, z.string().trim().max(max, `Maksimal ${max} karakter`).optional());

const todayJakarta = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

const isOwnPhoto = (url: string) =>
  url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`);

export const teacherProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
    nickname: optionalText(50),
    email: z.string().trim().toLowerCase().email("Email tidak valid"),
    gender: z.preprocess(blank, z.enum(["MALE", "FEMALE"]).optional()),
    birthDate: z.preprocess(
      blank,
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir tidak valid")
        .refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal lahir tidak valid")
        .refine((v) => v <= todayJakarta(), "Tanggal lahir tidak boleh di masa depan")
        .refine((v) => v >= "1930-01-01", "Tanggal lahir terlalu lama")
        .optional()
    ),
    phone: z.preprocess(
      blank,
      z.string().trim().regex(/^[0-9+\-\s()]{8,20}$/, "Nomor telepon tidak valid").optional()
    ),
    password: z.preprocess(
      blank,
      z
        .string()
        .min(8, "Password baru minimal 8 karakter")
        .max(72, "Password baru maksimal 72 karakter")
        .optional()
    ),
    currentPassword: z.preprocess(blank, z.string().optional()),
    photoUrl: z.preprocess(blank, z.string().refine(isOwnPhoto, "Alamat foto tidak valid").optional()),
    photoPublicId: z.preprocess(
      blank,
      z.string().startsWith("sekolah-minggu/teachers/", "ID foto tidak valid").optional()
    ),
    removePhoto: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  })
  .refine((d) => !d.password || !!d.currentPassword, {
    message: "Isi password saat ini untuk mengganti password",
    path: ["currentPassword"],
  });

export type TeacherProfileInput = z.infer<typeof teacherProfileSchema>;
