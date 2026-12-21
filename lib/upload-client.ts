import { getUploadSignature } from "@/lib/actions/upload";

export async function compressImage(file: File, maxSize = 800, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Gagal memproses foto"))),
      "image/jpeg",
      quality
    )
  );
}

export async function uploadPhoto(blob: Blob, kind: "children" | "teachers" = "children") {
  const sig = await getUploadSignature(kind);

  const body = new FormData();
  body.append("file", blob);
  body.append("api_key", sig.apiKey);
  body.append("timestamp", String(sig.timestamp));
  body.append("signature", sig.signature);
  body.append("folder", sig.folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  if (!res.ok) throw new Error("Upload gagal");

  const data = await res.json();
  return { url: data.secure_url as string, publicId: data.public_id as string };
}

export const uploadChildPhoto = (blob: Blob) => uploadPhoto(blob, "children");