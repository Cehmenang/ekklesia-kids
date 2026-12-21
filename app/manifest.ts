import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Absensi Ekklesia Kids",
    short_name: "Ekklesia Kids",
    description: "Absensi dan data anak Ekklesia Kids",
    start_url: "/",
    display: "standalone",
    background_color: "#F5FAFD",
    theme_color: "#006194",
    icons: [
      { src: '/Ekklesia192.png', sizes: '192x192', type: 'image/png' },
      { src: '/Ekklesia512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}