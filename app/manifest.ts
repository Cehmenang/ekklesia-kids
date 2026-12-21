import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Absensi Sekolah Minggu",
    short_name: "Sekolah Minggu",
    description: "Absensi dan data anak Sekolah Minggu",
    start_url: "/",
    display: "standalone",
    background_color: "#F5FAFD",
    theme_color: "#006194",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}