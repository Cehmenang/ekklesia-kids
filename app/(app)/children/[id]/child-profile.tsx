"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Flame, Minus, X } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";
import type { DayStatus, MonthView, Streak } from "@/lib/child-attendance";

gsap.registerPlugin(useGSAP);

type Props = {
  child: {
    fullName: string;
    nickname: string | null;
    photoUrl: string | null;
    isActive: boolean;
    age: number;
    className: string;
  };
  streak: Streak;
  months: MonthView[];
  initialMonth: number;
};

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const BADGE: Record<DayStatus, string> = {
  present: "bg-light-primary text-light-on-primary",
  absent: "border border-light-error bg-light-error-container text-light-on-error-container",
  permitted: "bg-light-secondary-container text-light-on-secondary-container",
  upcoming: "bg-light-surface-container text-light-on-surface-variant",
};

const PILL: Record<DayStatus, string> = {
  present: "bg-light-primary-soft text-light-on-primary-soft",
  absent: "bg-light-error-container text-light-on-error-container",
  permitted: "bg-light-secondary-container/30 text-light-on-secondary-container",
  upcoming: "bg-light-surface-container-low text-light-on-surface-variant",
};

const ICON_COLOR: Record<DayStatus, string> = {
  present: "text-light-primary",
  absent: "text-light-error",
  permitted: "text-light-secondary",
  upcoming: "text-light-on-surface-variant",
};

const ICON = { present: Check, absent: X, permitted: Minus, upcoming: Clock } as const;

const LEGEND: { status: DayStatus; label: string }[] = [
  { status: "present", label: "Hadir" },
  { status: "permitted", label: "Izin" },
  { status: "absent", label: "Absen" },
  { status: "upcoming", label: "Akan datang" },
];

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default function ChildProfile({ child, streak, months, initialMonth }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const streakRef = useRef<HTMLSpanElement>(null);
  const [monthIndex, setMonthIndex] = useState(initialMonth);

  const month = months[monthIndex];
  const active = streak.current > 0;

  useGSAP(
    () => {
      const reduced = prefersReducedMotion();
      if (!reduced) {
        gsap.from("[data-head]", {
          opacity: 0,
          y: 14,
          duration: 0.6,
          stagger: 0.07,
          ease: "power3.out",
          clearProps: "all",
        });
      }

      const counter = { v: 0 };
      gsap.to(counter, {
        v: streak.current,
        duration: reduced ? 0 : 0.9,
        delay: reduced ? 0 : 0.3,
        ease: "power2.out",
        onUpdate: () => {
          if (streakRef.current) streakRef.current.textContent = String(Math.round(counter.v));
        },
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from("[data-cell]", {
        opacity: 0,
        scale: 0.6,
        duration: 0.35,
        stagger: 0.008,
        ease: "back.out(1.6)",
        clearProps: "opacity,transform",
      });
      gsap.from("[data-pill]", {
        opacity: 0,
        y: 8,
        duration: 0.4,
        stagger: 0.05,
        delay: 0.1,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
    },
    { scope: root, dependencies: [monthIndex] },
  );

  useGSAP(
    () => {
      if (!active || prefersReducedMotion()) return;

      gsap.fromTo(
        "[data-flame-wrap]",
        { scale: 0, opacity: 0, transformOrigin: "50% 100%" },
        { scale: 1, opacity: 1, duration: 0.8, delay: 0.25, ease: "back.out(2)" },
      );

      gsap.to("[data-flame]", {
        scaleY: "random(1.05, 1.13)",
        scaleX: "random(0.93, 0.99)",
        rotation: "random(-3, 3)",
        transformOrigin: "50% 100%",
        duration: "random(0.22, 0.42)",
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        repeatRefresh: true,
      });

      gsap.to("[data-core]", {
        scaleY: "random(0.88, 1.15)",
        scaleX: "random(0.9, 1.08)",
        y: "random(-2, 1)",
        transformOrigin: "50% 100%",
        duration: "random(0.16, 0.3)",
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        repeatRefresh: true,
      });

      gsap.to("[data-glow]", {
        scale: 1.3,
        opacity: 0.85,
        duration: 1.4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });

      gsap.utils.toArray<HTMLElement>("[data-ember]").forEach((el, i) => {
        gsap.fromTo(
          el,
          { y: 0, x: 0, opacity: 1, scale: 1 },
          {
            y: "random(-100, -72)",
            x: "random(-24, 24)",
            opacity: 0,
            scale: 0.4,
            duration: "random(1.2, 1.8)",
            delay: i * 0.45,
            ease: "power1.out",
            repeat: -1,
            repeatRefresh: true,
          },
        );
      });
    },
    { scope: root, dependencies: [active] },
  );

  const cells = Array.from({ length: month.daysInMonth }, (_, i) => i + 1);

  return (
    <div ref={root} className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-gutter-xl text-light-on-surface">
      <header className="rounded-b-xl bg-light-primary px-page-margin pb-gutter-xl pt-gutter-lg text-light-on-primary">
        <div data-head className="flex items-center justify-between">
          <Link
            href="/children"
            aria-label="Kembali ke data anak"
            className="flex size-10 items-center justify-center rounded-full bg-light-primary-container text-light-on-primary-container transition-colors hover:bg-light-surface-container-lowest hover:text-light-primary focus-visible:outline-2 focus-visible:outline-light-secondary-container"
          >
            <ArrowLeft size={20} aria-hidden />
          </Link>
          <span className="text-label-md text-light-on-primary-container">Profil anak</span>
          <span className="size-10" aria-hidden />
        </div>

        <div data-head className="mt-gutter-lg flex items-center gap-gutter-lg">
          {child.photoUrl ? (
            <Image
              src={child.photoUrl}
              alt=""
              width={64}
              height={64}
              unoptimized
              className="size-16 shrink-0 rounded-full object-cover ring-4 ring-light-secondary-container"
            />
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-light-surface-container-lowest font-headline text-headline-lg text-light-primary ring-4 ring-light-secondary-container">
              {initialsOf(child.fullName)}
            </span>
          )}

          <div className="min-w-0">
            <h1 className="text-balance font-headline text-headline-lg">{child.fullName}</h1>
            <div className="mt-gutter-xs flex flex-wrap items-center gap-gutter-sm">
              <span className="rounded-full bg-light-secondary-container px-gutter-md py-gutter-xs text-label-md text-light-on-secondary-container">
                {child.isActive ? `Kelas ${child.className}` : "Nonaktif"}
              </span>
              <span className="text-body-md text-light-on-primary-container">
                {child.nickname ? `${child.nickname} · ` : ""}
                {child.age} tahun
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg px-page-margin py-gutter-lg">
        <section
          data-head
          aria-label="Rangkaian kehadiran"
          className="flex flex-col items-center rounded-lg bg-none px-gutter-lg pb-gutter-xl pt-gutter-xl text-center text-light-on-secondary-container"
        >
          <div className="relative flex size-40 items-end justify-center">
            <span
              data-glow
              aria-hidden
              className={`absolute inset-4 rounded-full bg-light-secondary-container blur-2xl ${active ? "opacity-60" : "opacity-0"}`}
            />
            {active &&
              ["left-[40%]", "left-[58%]", "left-[48%]", "left-[34%]"].map((position) => (
                <span
                  key={position}
                  data-ember
                  aria-hidden
                  className={`absolute bottom-16 size-2 rounded-full bg-light-secondary opacity-0 ${position}`}
                />
              ))}
            <div data-flame-wrap className={`relative mb-3 h-28 w-24 ${active ? "" : "opacity-40 grayscale"}`}>
              <Flame
                data-flame
                size={96}
                strokeWidth={1.6}
                aria-hidden
                className="absolute inset-x-0 bottom-0 fill-light-secondary-container stroke-light-secondary"
              />
              <span className="absolute inset-x-0 bottom-1.5 flex justify-center">
                <Flame data-core size={46} strokeWidth={0} aria-hidden className="fill-light-surface-container-lowest/80" />
              </span>
            </div>
          </div>

          <p className="mt-gutter-md flex items-baseline justify-center gap-gutter-sm">
            <span ref={streakRef} className="font-headline text-[44px] font-bold leading-none tabular-nums">
              0
            </span>
            <span className="font-headline text-[16px] font-bold">Minggu beruntun</span>
          </p>
          <p className="mt-gutter-sm text-pretty text-[12px] text-light-on-secondary-container/80">
            {active ? `Hadir terus sejak ${streak.since}` : "Belum ada rangkaian kehadiran"}
            {streak.best > 0 ? ` · Rekor terbaik ${streak.best}x` : ""}
          </p>
        </section>

        <section
          data-head
          aria-label="Kalender kehadiran"
          className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
              <h2 className="font-headline text-headline-md text-[20px] font-bold leading-tight">{month.title}</h2>
              <p className="text-[12px] tabular-nums text-light-on-surface-variant" aria-live="polite">
                {month.summary}
              </p>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                disabled={monthIndex === 0}
                onClick={() => setMonthIndex((i) => i - 1)}
                className="flex size-9 items-center justify-center rounded-sm bg-light-surface-container-low text-light-on-surface transition-colors hover:bg-light-surface-container disabled:opacity-40 disabled:hover:bg-light-surface-container-low"
              >
                <ChevronLeft size={18} aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                disabled={monthIndex === months.length - 1}
                onClick={() => setMonthIndex((i) => i + 1)}
                className="flex size-9 items-center justify-center rounded-sm bg-light-surface-container-low text-light-on-surface transition-colors hover:bg-light-surface-container disabled:opacity-40 disabled:hover:bg-light-surface-container-low"
              >
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs text-center">
            {WEEKDAYS.map((d, i) => (
              <span
                key={d}
                className={`rounded-sm py-gutter-xs text-label-md ${
                  i === 0 ? "bg-light-primary-soft text-light-on-primary-soft" : "text-light-on-surface-variant"
                }`}
              >
                {d}
              </span>
            ))}
          </div>

          <div key={month.key} className="grid grid-cols-7 items-center gap-gutter-xs text-center">
            {Array.from({ length: month.startWeekday }, (_, i) => (
              <span key={`empty-${i}`} className="h-9" aria-hidden />
            ))}
            {cells.map((day) => {
              const isSunday = (month.startWeekday + day - 1) % 7 === 0;
              const status = month.days[day];
              return (
                <span
                  key={day}
                  data-cell
                  className={`flex h-9 items-center justify-center rounded-sm ${isSunday ? "bg-light-primary-soft" : ""}`}
                >
                  <span
                    className={`inline-flex items-center justify-center tabular-nums ${
                      status
                        ? `size-8 rounded-full text-label-md ${BADGE[status]}`
                        : "text-body-md text-light-on-surface-variant"
                    }`}
                  >
                    {day}
                  </span>
                </span>
              );
            })}
          </div>

          <ul className="flex flex-wrap items-center gap-x-gutter-md gap-y-gutter-xs border-t border-light-outline-variant pt-gutter-md">
            {LEGEND.map((l) => (
              <li key={l.status} className="flex items-center gap-gutter-xs text-[12px] text-light-on-surface-variant">
                <span aria-hidden className={`size-3 rounded-full ${BADGE[l.status]}`} />
                {l.label}
              </li>
            ))}
          </ul>
        </section>

        <section data-head aria-label="Catatan ibadah Minggu" className="flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-[16px] font-bold">Catatan ibadah Minggu</h3>
          {month.details.length === 0 ? (
            <p className="rounded-lg border border-dashed border-light-outline-variant px-gutter-lg py-gutter-lg text-center text-body-md text-light-on-surface-variant">
              Belum ada catatan di bulan ini.
            </p>
          ) : (
            <ul key={month.key} className="grid grid-cols-2 gap-gutter-sm">
              {month.details.map((d) => {
                const Icon = ICON[d.status];
                return (
                  <li
                    key={d.day}
                    data-pill
                    className={`flex items-center justify-between gap-gutter-xs rounded px-gutter-md py-gutter-sm ${PILL[d.status]}`}
                  >
                    <span className="text-label-md tabular-nums">{d.label}</span>
                    <Icon size={16} strokeWidth={2.4} aria-hidden className={`shrink-0 ${ICON_COLOR[d.status]}`} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}