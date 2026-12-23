"use client";

import { useState, useTransition } from "react";
import { updateSessionRolesAction } from "@/lib/actions/attendance";
import SessionRolesFields, {
  type RoleTeacher,
  type RolesValue,
} from "@/components/session-roles-fields";

export default function SessionRolesEditor({
  sessionId,
  initial,
  teachers,
  locked,
}: {
  sessionId: string;
  initial: RolesValue;
  teachers: RoleTeacher[];
  locked: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const nameOf = (id: string) => {
    const t = teachers.find((x) => x.id === id);
    return t ? (t.nickname ?? t.name) : null;
  };

  const wl = nameOf(saved.worshipLeaderId) ?? "Belum ditentukan";
  const sermon =
    saved.sermonMode === "PER_CLASS" ? "Per kelas" : (nameOf(saved.preacherId) ?? "Belum ditentukan");

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await updateSessionRolesAction({
        sessionId,
        worshipLeaderId: draft.worshipLeaderId || null,
        sermonMode: draft.sermonMode,
        preacherId: draft.sermonMode === "SINGLE" ? draft.preacherId || null : null,
      });
      if (!res.ok) return setError(res.error);
      setSaved(draft);
      setEditing(false);
    });
  }

  return (
    <section aria-label="Petugas ibadah" className="border-b border-light-outline-variant/70 pb-gutter-md">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[18px] font-bold tracking-[-0.01em]">Petugas ibadah</h2>
        {!locked && !editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(saved);
              setEditing(true);
            }}
            className="rounded-sm px-gutter-xs font-label text-label-lg text-light-primary hover:underline focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            Ubah
          </button>
        )}
      </div>

      {editing ? (
        <div className="mt-gutter-md flex flex-col gap-gutter-lg">
          <SessionRolesFields teachers={teachers} value={draft} onChange={setDraft} idPrefix="edit-roles" />

          {error && (
            <p role="alert" className="text-[13px] text-light-error">
              {error}
            </p>
          )}

          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={save}
              disabled={pending}
              className="rounded-field bg-light-primary px-gutter-xl py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-70"
            >
              {pending ? "Menyimpan..." : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={pending}
              className="rounded-field px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <dl className="mt-gutter-sm grid grid-cols-[110px_1fr] gap-y-gutter-xs text-[14px]">
          <dt className="text-light-on-surface-variant">Worship leader</dt>
          <dd className="font-medium">{wl}</dd>
          <dt className="text-light-on-surface-variant">Firman</dt>
          <dd className="font-medium">{sermon}</dd>
        </dl>
      )}
    </section>
  );
}