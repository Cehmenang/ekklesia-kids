export function childPhotoUrl(url: string | null, size = 160) {
  if (!url) return null;
  return url.replace("/upload/", `/upload/c_fill,g_face,w_${size},h_${size},f_auto,q_auto/`);
}