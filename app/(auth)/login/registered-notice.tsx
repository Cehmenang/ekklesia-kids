"use client";

import { useSearchParams } from "next/navigation";
import { Notice } from "./fields";

export default function RegisteredNotice() {
  const registered = useSearchParams().get("registered") === "1";
  if (!registered) return null;

  return <Notice tone="success">Akun guru berhasil dibuat! Silakan masuk.</Notice>;
}