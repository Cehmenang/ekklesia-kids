"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CalendarPlus, ClipboardCheck, UserPlus, Users } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import type { DashboardData } from "@/lib/services/dashboard";

gsap.registerPlugin(useGSAP);

const NAV = [
  { href: "/attendance", label: "Buat Absen", icon: ClipboardCheck, primary: true },
  { href: "/attendance", label: "Buat Absen", icon: ClipboardCheck, primary: true },
  { href: "/events", label: "Buat Event", icon: CalendarPlus },
  { href: "/children", label: "Data Anak", icon: Users },
  { href: "/children/new", label: "Tambah Anak", icon: UserPlus },
];

function LedgerCell({
  label,
  value,
  right,
}: {
  label: string;
  value: number;
  right?: boolean;
}) {
  return (
    <div
      data-ledger
      className={`flex flex-col justify-between gap-gutter-xl py-gutter-lg motion-safe:opacity-0 ${
        right ? "pl-gutter-lg" : "pr-gutter-lg"
      }`}
    >
      <dt className="font-body text-body-md text-balance text-light-on-primary-container">{label}</dt>
      <dd
        data-count={value}
        className="text-[52px] font-bold leading-none tracking-[-0.04em] tabular-nums text-white"
      >
        {value}
      </dd>
    </div>
  );
}

export default function DashboardView({
  name,
  todayLabel,
  childCount,
  servedCount,
  birthdays,
}: DashboardData & { name: string }) {
  const root = useRef<HTMLDivElement>(null);

  const words = name.trim().split(/\s+/);
  const firstName = words[0];
  const initials = words.slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.fromTo("[data-reveal]", { opacity: 1, yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "power4.out" }, 0)
          .fromTo("[data-line]", { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.inOut" }, 0.35)
          .fromTo("[data-vline]", { opacity: 1, scaleY: 0 }, { scaleY: 1, duration: 0.7, ease: "power3.inOut" }, 0.5)
          .fromTo("[data-ledger]", { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.12 }, 0.35)
          .fromTo("[data-nav]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7 }, 1.05);

        if (root.current?.querySelector("[data-row]")) {
          tl.fromTo("[data-row]", { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.08 }, 0.9);
        }

        gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
          const end = Number(el.dataset.count);
          const counter = { value: 0 };
          el.textContent = "0";
          gsap.to(counter, {
            value: end,
            duration: 1.2,
            delay: 0.5,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = String(Math.round(counter.value));
            },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-36">
      <header className="rounded-b-[28px] bg-light-primary px-page-margin pb-gutter-lg pt-gutter-xl text-light-on-primary">
        <div className="flex items-center justify-between">
          <p className="font-label text-label-lg tabular-nums text-light-on-primary-container">{todayLabel}</p>
          <div className="flex items-center gap-gutter-md">
            <form action={logout}>
              <button
                type="submit"
                className="rounded-sm px-gutter-sm py-gutter-xs font-label text-label-lg text-light-on-primary-container underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
              >
                Keluar
              </button>
            </form>
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 font-label text-label-md"
            >
              {initials}
            </span>
          </div>
        </div>

        <h1 className="mt-12 overflow-hidden pb-1">
          <span
            data-reveal
            className="block text-[38px] font-extrabold leading-[1.05] tracking-[-0.035em] motion-safe:opacity-0"
          >
            Halo, {firstName}
          </span>
        </h1>
        <p className="mt-gutter-sm max-w-[30ch] font-body text-body-md text-pretty text-light-on-primary-container">
          Selamat melayani anak-anak Sekolah Minggu.
        </p>

        <dl className="relative mt-10 grid grid-cols-2">
  <span
    data-line
    aria-hidden
    className="absolute inset-x-0 top-0 h-px origin-left bg-white/30 motion-safe:opacity-0"
  />
  <span
    data-vline
    aria-hidden
    className="absolute bottom-0 left-1/2 top-0 w-px origin-top bg-white/30 motion-safe:opacity-0"
  />
  <LedgerCell label="Anak aktif" value={childCount} />
  <LedgerCell label="Kali melayani tahun ini" value={servedCount} right />
</dl>
      </header>

      <main className="px-page-margin pt-gutter-xl">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[18px] font-bold tracking-[-0.01em]">Ulang tahun terdekat</h2>
          {birthdays.length > 0 && (
            <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">
              {birthdays.length} anak
            </span>
          )}
        </div>

        {birthdays.length > 0 ? (
          <ul className="mt-gutter-sm divide-y divide-light-outline-variant/60">
            {birthdays.map((b) => (
              <li key={b.id} data-row className="flex items-center gap-gutter-lg py-gutter-lg motion-safe:opacity-0">
                <div className="w-10 shrink-0 text-center leading-none">
                  <div className="text-[26px] font-bold tracking-[-0.03em] tabular-nums">{b.day}</div>
                  <div className="mt-1 font-label text-label-md text-light-on-surface-variant">{b.month}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{b.name}</p>
                  <p className="text-[13px] text-light-on-surface-variant">Ulang tahun ke-{b.age}</p>
                </div>
                {b.soon && (
                  <span className="flex items-center gap-gutter-sm font-label text-label-lg text-light-secondary">
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-light-secondary-container" />
                    {b.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-gutter-lg font-body text-body-md text-light-on-surface-variant">
            Belum ada data anak. Tambahkan anak pertama lewat menu di bawah.
          </p>
        )}
      </main>
    </div>
  );
}