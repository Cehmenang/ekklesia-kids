// app/(app)/attendance/new/teacher-checklist.tsx
"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { FormSection } from "@/components/form-fields";

export type TeacherOption = {
  id: string;
  name: string;
  nickname: string | null;
  photo: string | null;
};

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default function TeacherChecklist({
  teachers,
  currentTeacherId,
}: {
  teachers: TeacherOption[];
  currentTeacherId: string;
}) {
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(teachers.some((t) => t.id === currentTeacherId) ? [currentTeacherId] : [])
  );
  const allChecked = teachers.length > 0 && checked.size === teachers.length;

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <FormSection title="Guru yang melayani">
      <div className="-mb-gutter-sm flex items-baseline justify-between">
        <p className="text-[13px] tabular-nums text-light-on-surface-variant">
          {checked.size} dari {teachers.length} guru hadir
        </p>
        {teachers.length > 1 && (
          <button
            type="button"
            onClick={() => setChecked(allChecked ? new Set() : new Set(teachers.map((t) => t.id)))}
            className="rounded-sm px-gutter-xs font-label text-label-lg text-light-primary transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            {allChecked ? "Kosongkan" : "Pilih semua"}
          </button>
        )}
      </div>

      <ul className="divide-y divide-light-outline-variant/60">
        {teachers.map((t) => {
          const on = checked.has(t.id);
          return (
            <li key={t.id}>
              <label className="flex cursor-pointer items-center gap-gutter-md py-gutter-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-light-primary">
                <input
                  type="checkbox"
                  name="teacherIds"
                  value={t.id}
                  checked={on}
                  onChange={() => toggle(t.id)}
                  className="sr-only"
                />
                {t.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-primary-soft text-[13px] font-bold text-light-on-primary-soft"
                  >
                    {initialsOf(t.name)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-gutter-sm">
                    <span className="truncate font-semibold">{t.name}</span>
                    {t.id === currentTeacherId && (
                      <span className="shrink-0 rounded-full bg-light-surface-container px-gutter-sm py-px font-label text-label-md text-light-on-surface-variant">
                        Kamu
                      </span>
                    )}
                  </span>
                  {t.nickname && (
                    <span className="block truncate text-[13px] text-light-on-surface-variant">{t.nickname}</span>
                  )}
                </span>
                <span
                  aria-hidden
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ${
                    on
                      ? "border-light-primary bg-light-primary text-light-on-primary"
                      : "border-light-outline text-transparent"
                  }`}
                >
                  <Check size={16} strokeWidth={3} />
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </FormSection>
  );
}