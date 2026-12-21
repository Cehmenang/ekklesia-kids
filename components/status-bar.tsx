"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

export type Status = { id: number; type: "success" | "error"; text: string };

export default function StatusBar({ status }: { status: Status }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(ref.current, { y: 10, opacity: 0, duration: 0.35, ease: "power3.out" });
    },
    { scope: ref }
  );

  const isError = status.type === "error";
  return (
    <div
      ref={ref}
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-gutter-sm rounded-field border px-gutter-md py-gutter-sm font-label text-label-md ${
        isError
          ? "border-light-error bg-light-error-container text-light-on-error-container"
          : "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
      }`}
    >
      {isError ? (
        <AlertCircle size={16} className="mt-px shrink-0" aria-hidden />
      ) : (
        <CheckCircle2 size={16} className="mt-px shrink-0" aria-hidden />
      )}
      <span>{status.text}</span>
    </div>
  );
}