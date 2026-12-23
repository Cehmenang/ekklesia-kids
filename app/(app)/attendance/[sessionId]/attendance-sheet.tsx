"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, Check, Search } from "lucide-react";
import {
  setAttendanceStatusAction,
  setManyAttendanceStatusAction,
} from "@/lib/actions/attendance";
import { SERVICE_TYPES, type ServiceTypeValue } from "@/lib/service-types";
import { prefersReducedMotion } from "@/lib/motion";
import StatusBar, { type Status } from "@/components/status-bar";
import TeacherAttendanceList, { type TeacherRow } from "./teacher-attendance-list";
import { CLASSES, type ClassName } from "@/lib/age-class";
import SessionRolesEditor from "./session-roles-editor";
import type { RoleTeacher, RolesValue } from "@/components/session-roles-fields";

export type { ClassName };

gsap.registerPlugin(useGSAP);

type AttendanceStatus = "PRESENT" | "ABSENT" | "PERMITTED";

export type SheetRow = {
  attendanceId: string;
  childId: string;
  fullName: string;
  nickname: string | null;
  photoUrl: string | null;
  age: number;
  className: ClassName;
  status: AttendanceStatus;
};

type Props = {
  sessionId: string;
  dateLabel: string;
  title: string | null;
  serviceType: ServiceTypeValue;
  existing: boolean;
  locked: boolean;
  rows: SheetRow[];
  teacherRows: TeacherRow[];
  upcoming: boolean;
  teachersDefaultOpen: boolean;
  rolesInitial: RolesValue;
  roleTeachers: RoleTeacher[];
};

type Change = { id: string; next: AttendanceStatus };

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default function AttendanceSheet({
  sessionId,
  dateLabel,
  title,
  serviceType,
  existing,
  locked,
  rows,
  teacherRows,
  upcoming,
  teachersDefaultOpen,
  roleTeachers,
  rolesInitial
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const indicatorReady = useRef(false);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const rowSeq = useRef<Record<string, number>>({});

  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(rows.map((r) => [r.attendanceId, r.status])),
  );
  // nilai awal konstan: teks angka dan bar dikendalikan GSAP setelah mount
  const [initialPresent] = useState(() => rows.filter((r) => r.status === "PRESENT").length);
  const counter = useRef({ v: initialPresent });

  const [activeClass, setActiveClass] = useState<ClassName>(
    () => CLASSES.find((c) => rows.some((r) => r.className === c)) ?? "Sedang",
  );
  const [query, setQuery] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [saving, setSaving] = useState(0);
  const [status, setStatus] = useState<Status | null>(null);

  const service = SERVICE_TYPES.find((t) => t.value === serviceType);
  const statusOf = (r: SheetRow): AttendanceStatus => statuses[r.attendanceId] ?? r.status;

  const total = rows.length;
  const presentTotal = rows.filter((r) => statusOf(r) === "PRESENT").length;
  const permittedTotal = rows.filter((r) => statusOf(r) === "PERMITTED").length;

  const classStats = useMemo(() => {
    const out = {} as Record<ClassName, { present: number; total: number }>;
    for (const c of CLASSES) out[c] = { present: 0, total: 0 };
    for (const r of rows) {
      out[r.className].total++;
      if ((statuses[r.attendanceId] ?? r.status) === "PRESENT") out[r.className].present++;
    }
    return out;
  }, [rows, statuses]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (r.className !== activeClass) return false;
      if (q && !`${r.fullName} ${r.nickname ?? ""}`.toLowerCase().includes(q)) return false;
      if (onlyPending && (statuses[r.attendanceId] ?? r.status) !== "ABSENT") return false;
      return true;
    });
  }, [rows, activeClass, query, onlyPending, statuses]);

  const pendingInClass = rows.filter(
    (r) => r.className === activeClass && (statuses[r.attendanceId] ?? r.status) === "ABSENT",
  ).length;

  /* ----------------------------- Animations -------------------------------- */

  const { contextSafe } = useGSAP({ scope: root });

  // Masuk halaman
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-head]", {
        opacity: 0,
        y: 14,
        duration: 0.6,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "all",
      });
      gsap.from("[data-bar]", {
        yPercent: 100,
        opacity: 0,
        duration: 0.6,
        delay: 0.25,
        ease: "power3.out",
        clearProps: "all",
      });
    },
    { scope: root },
  );

  // Daftar anak masuk berurutan setiap ganti kelas
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-row]", {
        opacity: 0,
        y: 10,
        duration: 0.45,
        stagger: 0.035,
        ease: "power3.out",
        delay: 0.1,
        clearProps: "all",
      });
    },
    { scope: root, dependencies: [activeClass] },
  );

  // Indikator tab bergeser mulus
  useGSAP(
    () => {
      if (!indicatorRef.current) return;
      const idx = CLASSES.indexOf(activeClass);
      const instant = !indicatorReady.current || prefersReducedMotion();
      gsap.to(indicatorRef.current, {
        xPercent: idx * 100,
        duration: instant ? 0 : 0.5,
        ease: "power3.out",
      });
      indicatorReady.current = true;
    },
    { scope: root, dependencies: [activeClass] },
  );

  // Angka dan progress bar
  useGSAP(
    () => {
      const dur = prefersReducedMotion() ? 0 : 0.6;
      gsap.to(counter.current, {
        v: presentTotal,
        duration: dur,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: () => {
          if (countRef.current) countRef.current.textContent = String(Math.round(counter.current.v));
        },
      });
      if (barRef.current) {
        gsap.to(barRef.current, {
          scaleX: total ? presentTotal / total : 0,
          duration: dur,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    },
    { scope: root, dependencies: [presentTotal, total] },
  );

  const pop = contextSafe((el: Element | null | undefined) => {
    if (!el || prefersReducedMotion()) return;
    gsap.fromTo(el, { scale: 0.8 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
  });

  /* ------------------------------- Handlers -------------------------------- */

  // Optimistik: UI berubah dulu, server menyusul. Gagal = dikembalikan ke nilai sebelumnya.
  function apply(changes: Change[]) {
    if (locked || changes.length === 0) return;

    const prev: Record<string, AttendanceStatus> = {};
    for (const c of changes) {
      prev[c.id] = statuses[c.id] ?? rows.find((r) => r.attendanceId === c.id)!.status;
    }

    const token = ++seq.current;
    for (const c of changes) rowSeq.current[c.id] = token;

    setStatus(null);
    setStatuses((s) => {
      const next = { ...s };
      for (const c of changes) next[c.id] = c.next;
      return next;
    });
    setSaving((n) => n + 1);

    void (async () => {
      try {
        const res =
          changes.length === 1
            ? await setAttendanceStatusAction({ attendanceId: changes[0].id, status: changes[0].next })
            : await setManyAttendanceStatusAction({
                sessionId,
                attendanceIds: changes.map((c) => c.id),
                status: changes[0].next,
              });
        if (!res.ok) throw new Error(res.error);
      } catch (e) {
        // hanya kembalikan baris yang belum diubah lagi oleh klik yang lebih baru
        setStatuses((s) => {
          const next = { ...s };
          for (const c of changes) {
            if (rowSeq.current[c.id] === token) next[c.id] = prev[c.id];
          }
          return next;
        });
        setStatus({
          id: Date.now(),
          type: "error",
          text: e instanceof Error && e.message ? e.message : "Gagal menyimpan. Coba lagi.",
        });
      } finally {
        setSaving((n) => n - 1);
      }
    })();
  }

  function toggle(r: SheetRow, host: Element | null) {
    const next: AttendanceStatus = statusOf(r) === "PRESENT" ? "ABSENT" : "PRESENT";
    apply([{ id: r.attendanceId, next }]);
    if (next === "PRESENT") pop(host?.querySelector("[data-check]"));
  }

  function togglePermit(r: SheetRow) {
    apply([{ id: r.attendanceId, next: statusOf(r) === "PERMITTED" ? "ABSENT" : "PERMITTED" }]);
  }

  function markAllInClass() {
    const targets = rows.filter((r) => r.className === activeClass && statusOf(r) === "ABSENT");
    apply(targets.map((r) => ({ id: r.attendanceId, next: "PRESENT" as const })));
  }

  /* --------------------------------- UI ------------------------------------ */

  return (
    <div ref={root} className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-48 text-light-on-surface">
      <header className="sticky top-0 z-20 flex items-center gap-gutter-md border-b border-light-outline-variant/70 bg-light-surface/90 px-page-margin py-gutter-md backdrop-blur-md">
        <Link
          href="/"
          aria-label="Kembali ke dashboard"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-[20px] font-bold leading-tight tracking-[-0.02em]">{dateLabel}</h1>
          <p className="flex items-center gap-gutter-sm text-[13px] text-light-on-surface-variant">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: service?.color }} />
            <span className="truncate">
              {service?.label}
              {title ? ` · ${title}` : ""}
            </span>
          </p>
        </div>
      </header>

      <div className="px-page-margin">
        {existing && (
          <p data-head className="mt-gutter-lg rounded-field bg-light-primary-soft px-gutter-lg py-gutter-md text-body-md text-light-on-primary-soft">
            Sesi di tanggal ini sudah ada, jadi lembar absennya langsung dibuka.
          </p>
        )}
        {teacherRows.length > 0 && (
          <>
          <div data-head className="mt-gutter-lg">
            <SessionRolesEditor
              sessionId={sessionId}
              initial={rolesInitial}
              teachers={roleTeachers}
              locked={locked}
            />
          </div>
          <div data-head className="mt-gutter-lg">
            <TeacherAttendanceList
              rows={teacherRows}
              upcoming={upcoming}
              defaultOpen={teachersDefaultOpen}
              locked={locked}
            />
          </div>
          </>
        )}
        {locked && (
          <p data-head className="mt-gutter-lg rounded-field bg-light-error-container px-gutter-lg py-gutter-md text-body-md text-light-on-error-container">
            Tahun pelayanan ini sudah ditutup, absensi hanya bisa dilihat.
          </p>
        )}

        <div data-head role="tablist" aria-label="Kelas" className="relative mt-gutter-lg grid grid-cols-3 border-b border-light-outline-variant">
          {CLASSES.map((c) => {
            const active = c === activeClass;
            const s = classStats[c];
            return (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveClass(c)}
                className={`flex flex-col items-center gap-gutter-xs py-gutter-md transition-colors duration-200 ${
                  active ? "text-light-primary" : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <span className="text-label-lg">{c}</span>
                <span className="text-label-md tabular-nums opacity-80">
                  {s.present}/{s.total}
                </span>
              </button>
            );
          })}
          <span ref={indicatorRef} aria-hidden className="absolute -bottom-px left-0 h-0.5 w-1/3 bg-light-primary" />
        </div>

        <div data-head className="relative mt-gutter-lg">
          <Search size={18} aria-hidden className="pointer-events-none absolute left-gutter-lg top-1/2 -translate-y-1/2 text-light-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari nama anak"
            placeholder="Cari nama anak"
            className="h-11 w-full rounded-field border border-light-outline-variant bg-light-surface-container-lowest pl-11 pr-gutter-lg text-body-md placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/20"
          />
        </div>

        <div data-head className="mt-gutter-md flex items-center justify-between">
          <div className="inline-flex rounded-full bg-light-surface-container p-gutter-xs">
            <button
              type="button"
              aria-pressed={!onlyPending}
              onClick={() => setOnlyPending(false)}
              className={`rounded-full px-gutter-md py-gutter-xs text-label-md transition-colors duration-200 ${
                !onlyPending ? "bg-light-surface-container-lowest text-light-on-surface" : "text-light-on-surface-variant"
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              aria-pressed={onlyPending}
              onClick={() => setOnlyPending(true)}
              className={`rounded-full px-gutter-md py-gutter-xs text-label-md transition-colors duration-200 ${
                onlyPending ? "bg-light-surface-container-lowest text-light-on-surface" : "text-light-on-surface-variant"
              }`}
            >
              Belum hadir <span className="tabular-nums">({pendingInClass})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={markAllInClass}
            disabled={locked || pendingInClass === 0}
            className="rounded-sm px-gutter-sm py-gutter-xs text-label-lg text-light-primary hover:bg-light-primary-soft disabled:opacity-40 disabled:hover:bg-transparent"
          >
            Tandai semua
          </button>
        </div>

        {visible.length === 0 ? (
          <p className="mt-gutter-xl rounded-lg border border-dashed border-light-outline-variant px-gutter-lg py-gutter-xl text-center text-body-md text-light-on-surface-variant">
            {query
              ? "Nama tidak ditemukan di kelas ini."
              : onlyPending
                ? "Semua anak di kelas ini sudah ditandai."
                : "Belum ada anak di kelas ini."}
          </p>
        ) : (
          <ul className="mt-gutter-lg overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
            {visible.map((r, i) => {
              const st = statusOf(r);
              const present = st === "PRESENT";
              const permitted = st === "PERMITTED";
              return (
                <li
                  key={r.attendanceId}
                  data-row
                  className={`flex items-center gap-gutter-md px-gutter-lg py-gutter-md transition-colors duration-200 ${
                    i > 0 ? "border-t border-light-outline-variant/60" : ""
                  } ${present ? "bg-light-primary-soft/60" : ""}`}
                >
                  <div
                    className={`flex min-w-0 flex-1 items-center gap-gutter-md ${locked ? "" : "cursor-pointer"}`}
                    onClick={(e) => !locked && toggle(r, e.currentTarget.closest("li"))}
                  >
                    {r.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photoUrl} alt="" className="size-10 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span
                        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full text-label-lg transition-colors duration-200 ${
                          present
                            ? "bg-light-primary text-light-on-primary"
                            : "bg-light-surface-container text-light-on-surface-variant"
                        }`}
                      >
                        {initialsOf(r.fullName)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-body-md font-medium text-light-on-surface">{r.fullName}</p>
                      <p className="text-label-md text-light-on-surface-variant">
                        {r.nickname ? `${r.nickname} · ` : ""}
                        {r.age} thn
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={permitted}
                    disabled={locked}
                    onClick={() => togglePermit(r)}
                    className={`h-8 shrink-0 rounded-full px-gutter-md text-label-md transition-colors duration-200 disabled:opacity-60 ${
                      permitted
                        ? "bg-light-secondary-container text-light-on-secondary-container"
                        : "text-light-on-surface-variant hover:bg-light-surface-container"
                    }`}
                  >
                    Izin
                  </button>

                  <button
                    type="button"
                    data-check
                    aria-pressed={present}
                    aria-label={`${present ? "Batalkan hadir" : "Tandai hadir"} ${r.fullName}`}
                    disabled={locked}
                    onClick={(e) => toggle(r, e.currentTarget.closest("li"))}
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 disabled:opacity-60 ${
                      present
                        ? "border-light-primary bg-light-primary text-light-on-primary"
                        : "border-light-outline-variant text-transparent hover:border-light-primary"
                    } ${permitted ? "opacity-40" : ""}`}
                  >
                    <Check size={16} strokeWidth={2.4} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div
        data-bar
        className="fixed inset-x-0 bottom-0 z-20 border-t border-light-outline-variant/70 bg-light-surface/90 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-gutter-sm px-page-margin pb-[calc(12px+env(safe-area-inset-bottom))] pt-gutter-md">
        {status && <StatusBar key={status.id} status={status} />}
        <div className="flex items-center gap-gutter-lg">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-gutter-xs">
              <span ref={countRef} className="font-headline text-headline-lg tabular-nums">
                {initialPresent}
              </span>
              <span className="text-body-md text-light-on-surface-variant">
                / {total} anak hadir{permittedTotal > 0 ? ` · ${permittedTotal} izin` : ""}
              </span>
            </div>
            <div className="mt-gutter-sm h-1 overflow-hidden rounded-full bg-light-surface-container">
              <div
                ref={barRef}
                className="h-full origin-left rounded-full bg-light-primary"
                style={{ transform: `scaleX(${total ? initialPresent / total : 0})` }}
              />
            </div>
            <p className="mt-gutter-xs text-label-md text-light-on-surface-variant" aria-live="polite">
              {saving > 0 ? "Menyimpan…" : "Tersimpan otomatis"}
            </p>
          </div>
          <Link
            href="/"
            className="flex h-12 shrink-0 items-center rounded-field bg-light-primary px-gutter-xl text-label-lg text-light-on-primary transition duration-200 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.98]"
          >
            Selesai
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}