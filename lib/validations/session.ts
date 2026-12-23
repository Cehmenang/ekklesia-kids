import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const generateSessionSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal tidak valid"),
  serviceType: z.enum(["BIASA", "PASKAH", "NATAL", "KEMERDEKAAN", "GABUNGAN"], {
    message: "Pilih jenis ibadah",
  }),
  teacherIds: z.array(z.string().min(1)).max(100).default([]),
  title: z.preprocess(blank, z.string().trim().max(100, "Judul maksimal 100 karakter").optional()),
  note: z.preprocess(blank, z.string().trim().max(300, "Catatan maksimal 300 karakter").optional()),
  worshipLeaderId: z.preprocess(blank, z.string().min(1).optional()),
  sermonMode: z.enum(["PER_CLASS", "SINGLE"]).default("PER_CLASS"),
  preacherId: z.preprocess(blank, z.string().min(1).optional()),
});