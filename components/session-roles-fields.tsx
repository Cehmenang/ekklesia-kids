"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SelectField } from "@/components/form-fields";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

export type RoleTeacher = { id: string; name: string; nickname: string | null };
export type SermonModeValue = "PER_CLASS" | "SINGLE";
export type RolesValue = {
  worshipLeaderId: string;
  sermonMode: SermonModeValue;
  preacherId: string;
};

const MODES: { value: SermonModeValue; label: string }[] = [
  { value: "PER_CLASS", label: "Per kelas" },
  { value: "SINGLE", label: "Satu orang" },
];

const optionLabel = (t: RoleTeacher) => (t.nickname ? `${t.name} (${t.nickname})` : t.name);

export default function SessionRolesFields({
  teachers,
  value,
  onChange,
  onModeTouched,
  idPrefix = "roles",
}: {
  teachers: RoleTeacher[];
  value: RolesValue;
  onChange: (next: RolesValue) => void;
  onModeTouched?: () => void;
  idPrefix?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  // Kolom pembawa firman membuka dengan tinggi yang dianimasikan
  useGSAP(
    () => {
      if (value.sermonMode !== "SINGLE" || prefersReducedMotion()) return;
      gsap.from("[data-preacher]", {
        height: 0,
        opacity: 0,
        duration: 0.35,
        ease: "power3.out",
        clearProps: "height,opacity",
      });
    },
    { scope: root, dependencies: [value.sermonMode] }
  );

  return (
    <div ref={root} className="flex flex-col gap-gutter-lg">
      <SelectField
        label="Worship leader"
        id={`${idPrefix}-wl`}
        value={value.worshipLeaderId}
        onChange={(e) => onChange({ ...value, worshipLeaderId: e.target.value })}
      >
        <option value="">Belum ditentukan</option>
        {teachers.map((t) => (
          <option key={t.id} value={t.id}>
            {optionLabel(t)}
          </option>
        ))}
      </SelectField>

      <div className="flex flex-col gap-gutter-sm">
        <span id={`${idPrefix}-mode`} className="font-label text-label-md text-light-on-surface">
          Firman Tuhan
        </span>
        <div role="radiogroup" aria-labelledby={`${idPrefix}-mode`} className="grid grid-cols-2 gap-gutter-sm">
          {MODES.map((m) => {
            const selected = value.sermonMode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  onModeTouched?.();
                  onChange({ ...value, sermonMode: m.value });
                }}
                className={`rounded-field border py-gutter-md font-label text-label-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-light-primary ${
                  selected
                    ? "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
                    : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <p className="text-[13px] text-light-on-surface-variant">
          {value.sermonMode === "PER_CLASS"
            ? "Firman dibawakan masing-masing guru kelas, jadi nggak perlu menunjuk satu nama."
            : "Satu guru membawakan firman untuk semua kelas."}
        </p>
      </div>

      {value.sermonMode === "SINGLE" && (
        <div data-preacher className="-mx-1 -my-1 overflow-hidden px-1 py-1">
          <SelectField
            label="Pembawa firman"
            id={`${idPrefix}-preacher`}
            value={value.preacherId}
            onChange={(e) => onChange({ ...value, preacherId: e.target.value })}
          >
            <option value="">Belum ditentukan</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {optionLabel(t)}
              </option>
            ))}
          </SelectField>
        </div>
      )}
    </div>
  );
}