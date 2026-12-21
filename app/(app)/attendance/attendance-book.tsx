"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { SERVICE_TYPES, type ServiceTypeValue } from "@/lib/service-types";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

const CLASSES = ["Balita", "Pratama", "Madya", "Remaja"] as const;
type ClassName = (typeof CLASSES)[number];

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export type BookItem = {
  id: string;
  dateLabel: string;
  month: number;
  isToday: boolean;
  daysUntil: number; 
  countdown: string | null; 
  title: string | null;
  serviceType: ServiceTypeValue;
  present: number;
  total: number;
  byClass: Record<ClassName, number>;
};

type Props = {
  year: number;
  years: number[];
  closed: boolean;
  sessions: BookItem[];
};

function statsOf(list: BookItem[]) {
  const held = list.filter((s) => s.daysUntil <= 0);
  if (held.length === 0) return { n: list.length, held: 0, avgPresent: 0, avgTotal: 0, pct: 0 };

  const sumPresent = held.reduce((a, s) => a + s.present, 0);
  const sumTotal = held.reduce((a, s) => a + s.total, 0);
  return {
    n: list.length,
    held: held.length,
    avgPresent: Math.round(sumPresent / held.length),
    avgTotal: Math.round(sumTotal / held.length),
    pct: sumTotal ? Math.round((sumPresent / sumTotal) * 100) : 0,
  };
}

export default function AttendanceBook({ year, years, closed, sessions }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const avgRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  const [activeMonth, setActiveMonth] = useState<number | "all">("all");

  const months = useMemo(() => {
    const seen: number[] = [];
    for (const s of sessions) if (!seen.includes(s.month)) seen.push(s.month);
    return seen;
  }, [sessions]);

  const filtered = useMemo(
    () => (activeMonth === "all" ? sessions : sessions.filter((s) => s.month === activeMonth)),
    [sessions, activeMonth],
  );

  const stats = statsOf(filtered);

  const [initial] = useState(() => statsOf(sessions));
  const nums = useRef({ avg: initial.avgPresent, pct: initial.pct });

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
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-card]", {
        opacity: 0,
        y: 12,
        duration: 0.5,
        stagger: 0.05,
        ease: "power3.out",
        delay: 0.1,
        clearProps: "opacity,transform",
      });
      if (root.current?.querySelector("[data-fill]")) {
        gsap.from("[data-fill]", {
          scaleX: 0,
          duration: 0.8,
          stagger: 0.05,
          ease: "power3.out",
          delay: 0.25,
        });
      }
    },
    { scope: root, dependencies: [activeMonth] },
  );

  useGSAP(
    () => {
      const dur = prefersReducedMotion() ? 0 : 0.7;
      gsap.to(nums.current, {
        avg: stats.avgPresent,
        pct: stats.pct,
        duration: dur,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: () => {
          if (avgRef.current) avgRef.current.textContent = String(Math.round(nums.current.avg));
          if (pctRef.current) pctRef.current.textContent = `${Math.round(nums.current.pct)}%`;
        },
      });
    },
    { scope: root, dependencies: [stats.avgPresent, stats.pct] },
  );

  return (
    <div ref={root} className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-32 text-light-on-surface">
      <header className="sticky top-0 z-20 border-b border-light-outline-variant/70 bg-light-surface/90 px-page-margin py-gutter-md backdrop-blur-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex min-w-0 items-center gap-gutter-md">
            <Link
              href="/"
              aria-label="Kembali ke dashboard"
              className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <ArrowLeft size={20} aria-hidden />
            </Link>
            <div className="min-w-0">
              <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em]">Buku Absen</h1>
              <p className="truncate text-[13px] text-light-on-surface-variant">
                {closed ? "Tahun ditutup, hanya bisa dilihat" : "Ketuk sesi untuk edit kehadiran"}
              </p>
            </div>
          </div>

          <nav aria-label="Tahun pelayanan" className="flex shrink-0 items-center gap-gutter-xs">
            {years.map((y) =>
              y === year ? (
                <span
                  key={y}
                  aria-current="page"
                  className="rounded-full bg-light-secondary-container px-gutter-md py-gutter-xs text-label-md tabular-nums text-light-on-secondary-container"
                >
                  {y}
                </span>
              ) : (
                <Link
                  key={y}
                  href={`/attendance?year=${y}`}
                  className="rounded-full px-gutter-sm py-gutter-xs text-label-md tabular-nums text-light-on-surface-variant transition-colors hover:bg-light-surface-container"
                >
                  {y}
                </Link>
              ),
            )}
          </nav>
        </div>
      </header>

      <div className="px-page-margin">
        <Link
          data-head
          href="/attendance/add"
          className="mt-gutter-lg flex items-center gap-gutter-md rounded-lg bg-light-primary px-gutter-lg py-gutter-md text-light-on-primary transition duration-200 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-primary-container">
            <Plus size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-label-lg">Buat sesi absen baru</span>
            <span className="block text-label-md font-normal text-light-on-primary-container">
              Mulai absen untuk ibadah Minggu
            </span>
          </span>
          <ChevronRight size={18} aria-hidden />
        </Link>

        {sessions.length > 0 && (
          <div
            data-head
            role="tablist"
            aria-label="Filter bulan"
            className="-mx-page-margin mt-gutter-lg flex items-center gap-gutter-sm overflow-x-auto px-page-margin [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {(["all", ...months] as const).map((m) => {
              const active = activeMonth === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveMonth(m)}
                  className={`shrink-0 rounded-full px-gutter-lg py-gutter-sm text-label-lg transition-colors duration-200 ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                  }`}
                >
                  {m === "all" ? "Semua" : MONTHS[m]}
                </button>
              );
            })}
          </div>
        )}

        {sessions.length === 0 ? (
          <div data-head className="mt-gutter-xl rounded-lg border border-dashed border-light-outline-variant px-gutter-lg py-gutter-xl text-center">
            <p className="font-headline text-[16px] font-bold">Belum ada sesi di {year}</p>
            <p className="mt-gutter-xs text-body-md text-light-on-surface-variant">
              Buat sesi pertama lewat tombol di atas.
            </p>
          </div>
        ) : (
          <>
          {stats.held > 0 && (
            <section
                data-head
                aria-label="Ringkasan rata-rata kehadiran"
                className="mt-gutter-lg flex items-center justify-between gap-gutter-md rounded-lg bg-light-primary p-gutter-lg text-light-on-primary"
            >
              <div className="min-w-0">
                <p className="text-label-md text-light-on-primary-container">Rata-rata kehadiran</p>
                <p className="mt-gutter-xs flex items-baseline gap-gutter-sm">
                  <span ref={avgRef} className="font-headline text-[40px] font-bold leading-none tracking-[-0.03em] tabular-nums">
                    {initial.avgPresent}
                  </span>
                  <span className="text-body-md tabular-nums text-light-on-primary-container">
                    / {stats.avgTotal} anak per pertemuan
                  </span>
                </p>
              </div>
              <span
                ref={pctRef}
                className="shrink-0 rounded-md bg-light-secondary-container px-gutter-md py-gutter-sm font-headline text-[17px] font-bold tabular-nums text-light-on-secondary-container"
              >
                {initial.pct}%
              </span>
            </section>
          )}

            <section data-head aria-label="Daftar sesi" className="mt-gutter-xl">
              <div className="flex items-baseline justify-between">
                <h2 className="font-headline text-[16px] font-bold">Daftar sesi</h2>
                <span className="text-label-md tabular-nums text-light-on-surface-variant">{stats.n} sesi</span>
              </div>

              <ul className="mt-gutter-md flex flex-col gap-gutter-md">
                                {filtered.map((s) => {
                  const upcoming = s.daysUntil > 0;
                  const pct = s.total ? s.present / s.total : 0;
                  const service = SERVICE_TYPES.find((t) => t.value === s.serviceType);
                  const parts = CLASSES.filter((c) => s.byClass[c] > 0).map((c) => `${c} ${s.byClass[c]}`);
                  const tone = s.isToday
                    ? "border-light-primary bg-light-primary-soft hover:bg-light-primary-soft/70"
                    : upcoming
                      ? "border-dashed border-light-outline bg-light-surface hover:bg-light-surface-container-low"
                      : "border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low";

                  return (
                    <li key={s.id} data-card>
                      <Link
                        href={`/attendance/${s.id}`}
                        className={`block rounded-lg border p-gutter-lg transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${tone}`}
                      >
                        <div className="flex items-start justify-between gap-gutter-md">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <span className="font-headline text-[16px] font-bold leading-tight tabular-nums">
                                {s.dateLabel}
                              </span>
                              {s.isToday && (
                                <span className="rounded-full bg-light-secondary-container px-gutter-sm py-gutter-xs text-label-md text-light-on-secondary-container">
                                  Hari ini
                                </span>
                              )}
                            </div>
                            <p className="mt-gutter-xs flex items-center gap-gutter-sm text-body-md text-light-on-surface-variant">
                              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: service?.color }} />
                              <span className="truncate">
                                {service?.label}
                                {s.title ? ` · ${s.title}` : ""}
                              </span>
                            </p>
                          </div>
                          <span className="flex shrink-0 items-center gap-gutter-xs text-light-primary">
                            {upcoming ? (
                              <span className="text-label-lg font-semibold">{s.countdown}</span>
                            ) : (
                              <span className="font-headline text-[17px] font-bold tabular-nums">
                                {s.present}/{s.total}
                              </span>
                            )}
                            <ChevronRight size={18} aria-hidden />
                          </span>
                        </div>

                        {!upcoming && (
                          <div className="mt-gutter-md h-1.5 overflow-hidden rounded-full bg-light-surface-container">
                            <div
                              data-fill
                              className="h-full origin-left rounded-full bg-light-primary"
                              style={{ transform: `scaleX(${pct})` }}
                            />
                          </div>
                        )}

                        <div className="mt-gutter-md flex items-center justify-between gap-gutter-sm">
                          <span className="truncate text-body-sm text-[12px] tabular-nums text-light-on-surface-variant">
                            {upcoming
                              ? "Belum dimulai"
                              : parts.length > 0
                                ? parts.join(" · ")
                                : "Belum ada yang hadir"}
                          </span>
                          <span className="shrink-0 text-label-md text-light-primary">{closed ? "Lihat" : "Edit"}</span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}