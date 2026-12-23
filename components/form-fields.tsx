"use client";

import {
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

const inputClass =
  "w-full rounded-field border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface transition-colors duration-150 placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary";

export function Field({
  label,
  id,
  ...props
}: { label: string; id: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-gutter-xs">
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
}: { label: string; id: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>
      <div className="relative flex items-center">
        <input id={id} type={show ? "text" : "password"} className={`${inputClass} pr-11`} {...props} />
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

export function TextArea({
  label,
  id,
  ...props
}: { label: string; id: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>
      <textarea id={id} rows={2} className={`${inputClass} resize-none`} {...props} />
    </div>
  );
}

export function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-light-outline-variant/70 py-gutter-xl first:border-t-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em] text-light-on-surface">{title}</h2>
      <div className="mt-gutter-lg flex flex-col gap-gutter-lg">{children}</div>
    </section>
  );
}

export function SelectField({
  label,
  id,
  children,
  ...props
}: { label: string; id: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>
      <div className="relative">
        <select id={id} className={`${inputClass} appearance-none pr-10`} {...props}>
          {children}
        </select>
        <ChevronDown
          size={18}
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
        />
      </div>
    </div>
  );
}