"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";

gsap.registerPlugin(useGSAP);

const inputClass =
  "w-full rounded-field border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface transition-colors duration-150 placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary";

export function Field({
  label,
  id,
  ...props
}: { label: string; id: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="auth-field flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>
      <input id={id} className={inputClass} {...props} />
    </div>
  );
}

export function PasswordField({
  label,
  id,
  ...props
}: { label: string; id: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="auth-field flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={show ? "text" : "password"}
          className={`${inputClass} pr-11`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          className="absolute right-3 inline-flex text-light-on-surface-variant transition-colors hover:text-light-primary"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function SubmitButton({
  pending,
  idle,
  busy,
}: {
  pending: boolean;
  idle: string;
  busy: string;
}) {
  return (
    <div className="auth-field pt-gutter-sm">
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-field bg-light-primary px-gutter-xl py-gutter-md font-label text-label-lg text-light-on-primary transition duration-150 hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-70"
      >
        {pending ? busy : idle}
      </button>
    </div>
  );
}

// Banner status: masuk dengan fade + slide halus
export function Notice({
  tone,
  children,
}: {
  tone: "success" | "error";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.from(ref.current, { y: -8, opacity: 0, duration: 0.4, ease: "power3.out" });
    },
    { scope: ref }
  );

  const isError = tone === "error";
  return (
    <div
      ref={ref}
      role={isError ? "alert" : "status"}
      className={`flex items-center gap-gutter-sm rounded-field border px-gutter-md py-gutter-sm font-label text-label-md ${
        isError
          ? "border-light-error bg-light-error-container text-light-on-error-container"
          : "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
      }`}
    >
      {isError ? <AlertCircle size={16} className="shrink-0" /> : <CheckCircle2 size={16} className="shrink-0" />}
      <span>{children}</span>
    </div>
  );
}