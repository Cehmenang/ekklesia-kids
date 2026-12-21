"use server";

import { auth } from "@/auth";
import { cloudinary } from "@/lib/cloudinary";

const FOLDERS = {
  children: "sekolah-minggu/children",
  teachers: "sekolah-minggu/teachers",
} as const;

export async function getUploadSignature(kind: keyof typeof FOLDERS = "children") {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  if (!(kind in FOLDERS)) throw new Error("Jenis upload tidak valid");

  const folder = FOLDERS[kind];
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET!
  );

  return {
    signature,
    timestamp,
    folder,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
  };
}