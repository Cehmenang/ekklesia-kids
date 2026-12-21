"use client";

import { useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Check, ChevronDown } from "lucide-react";
import { setTeacherAttendanceStatusAction } from "@/lib/actions/attendance";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

type Status = "PRESENT" | "ABSENT" | "PERMITTED";

export type TeacherRow = {
  id: string; // id baris TeacherAttendance
  status: Status;
  name: string;
  nickname: string | null;
  photo: string | null;
  isMe: boolean;
};

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const STATUS_LABEL: Record<Status, string> = {
  PRESENT: "Hadir",
  PERMITTED: "Izin",
  ABSENT: "Belum hadir",
};

export default function TeacherAttendanceList({
  rows,
  upcoming,
  defaultOpen,
  locked,
}: {
  rows: TeacherRow[];
  upcoming: boolean;
  defaultOpen: boolean;
  locked: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [statuses, setStatuses] = useState<Record<string, Status>>(() =>
    Object.fromEntries(rows.map((r) => [r.id, r.status]))
  );
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const present = rows.filter((r) => statuses[r.id] === "PRESENT").length;

  useGSAP(
    () => {
      const el = panelRef.current;
      if (!el) return;
      const to = { height: open ? "auto" : 0, opacity: open ? 1 : 0 };
      if (prefersReducedMotion()) gsap.set(el, to);
      else gsap.to(el, { ...to, duration: 0.35, ease: "power3.inOut" });
    },
    { dependencies: [open] }
  );

  function change(id: string, next: Status) {
    const prev = statuses[id];
    setError(null);
    setStatuses((s) => ({ ...s, [id]: next })); // langsung berubah di layar

    startTransition(async () => {
      const res = await setTeacherAttendanceStatusAction({ rowId: id, status: next });
      if (!res.ok) {
        setStatuses((s) => ({ ...s, [id]: prev })); // gagal: kembalikan
        setError(res.error);
      }
    });
  }

  return (
    <section aria-label="Kehadiran guru" className="border-b border-light-outline-variant/70">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="teacher-panel"
        className="flex w-full items-center justify-between gap-gutter-md py-gutter-md text-left focus-visible:outline-2 focus-visible:outline-light-primary"
      >
        <span>
          <span className="block text-[18px] font-bold tracking-[-0.01em]">Guru</span>
          <span className="block text-[13px] tabular-nums text-light-on-surface-variant">
            {present} dari {rows.length} {upcoming ? "rencana hadir" : "hadir"}
          </span>
        </span>
        <ChevronDown
          size={18}
          aria-hidden
          className={`shrink-0 text-light-on-surface-variant transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        ref={panelRef}
        id="teacher-panel"
        inert={!open}
        aria-hidden={!open}
        style={{ height: defaultOpen ? "auto" : 0, opacity: defaultOpen ? 1 : 0 }}
        className="overflow-hidden"
      >
        {upcoming && !locked && (
          <p className="pb-gutter-sm text-[13px] text-light-on-surface-variant">
            Ini rencana kehadiran. Angka &quot;kali melayani&quot; baru bertambah saat tanggalnya tiba.
          </p>
        )}

        <ul className="divide-y divide-light-outline-variant/60 pb-gutter-md">
          {rows.map((r) => {
            const status = statuses[r.id];
            const on = status === "PRESENT";
            const excused = status === "PERMITTED";

            return (
              <li key={r.id} className="flex items-center gap-gutter-md py-gutter-md">
                {r.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-primary-soft text-[13px] font-bold text-light-on-primary-soft"
                  >
                    {initialsOf(r.name)}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-gutter-sm">
                    <span className="truncate font-semibold">{r.name}</span>
                    {r.isMe && (
                      <span className="shrink-0 rounded-full bg-light-surface-container px-gutter-sm py-px font-label text-label-md text-light-on-surface-variant">
                        Kamu
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[13px] text-light-on-surface-variant">
                    {locked ? STATUS_LABEL[status] : (r.nickname ?? STATUS_LABEL[status])}
                  </p>
                </div>

                {!locked && (
                  <>
                    <button
                      type="button"
                      aria-pressed={excused}
                      onClick={() => change(r.id, excused ? "ABSENT" : "PERMITTED")}
                      className={`shrink-0 rounded-full border px-gutter-md py-gutter-xs font-label text-label-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-light-primary ${
                        excused
                          ? "border-light-secondary bg-light-secondary-soft text-light-on-secondary-soft"
                          : "border-light-outline-variant text-light-on-surface-variant hover:border-light-outline"
                      }`}
                    >
                      Izin
                    </button>

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${r.name} ${upcoming ? "rencana hadir" : "hadir"}`}
                      onClick={() => change(r.id, on ? "ABSENT" : "PRESENT")}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                        on
                          ? "border-light-primary bg-light-primary text-light-on-primary"
                          : "border-light-outline text-transparent"
                      }`}
                    >
                      <Check size={18} strokeWidth={3} aria-hidden />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>

        {error && (
          <p role="alert" className="pb-gutter-md text-[13px] text-light-error">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}