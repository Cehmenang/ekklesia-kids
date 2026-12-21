import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const optionalText = (max: number) =>
  z.preprocess(blank, z.string().trim().max(max, `Maksimal ${max} karakter`).optional());

const todayJakarta = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

const isOwnPhoto = (url: string) =>
  url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`);

export const childSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(100, "Nama lengkap maksimal 100 karakter"),
  nickname: optionalText(50),
  gender: z.preprocess(blank, z.enum(["MALE", "FEMALE"]).optional()),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir wajib diisi")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal lahir tidak valid")
    .refine((v) => v <= todayJakarta(), "Tanggal lahir tidak boleh di masa depan")
    .refine((v) => v >= "2000-01-01", "Tanggal lahir terlalu lama"),
  parentName: optionalText(100),
  parentPhone: z.preprocess(
    blank,
    z.string().trim().regex(/^[0-9+\-\s()]{8,20}$/, "Nomor WhatsApp tidak valid").optional()
  ),
  address: optionalText(300),
  notes: optionalText(500),
  isActive: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  photoUrl: z.preprocess(blank, z.string().refine(isOwnPhoto, "Alamat foto tidak valid").optional()),
  photoPublicId: z.preprocess(
    blank,
    z.string().startsWith("sekolah-minggu/children/", "ID foto tidak valid").optional()
  ),
});

export type ChildInput = z.infer<typeof childSchema>;