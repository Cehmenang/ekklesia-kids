"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ChevronRight, Search, UserPlus } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

const CLASSES = ["Balita", "Pratama", "Madya", "Remaja"] as const;
export type ClassName = (typeof CLASSES)[number];

export type ChildRow = {
  id: string;
  fullName: string;
  nickname: string | null;
  photoUrl: string | null;
  isActive: boolean;
  age: number;
  className: ClassName;
  birthLabel: string;
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default function ChildrenList({ rows }: { rows: ChildRow[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [activeClass, setActiveClass] = useState<ClassName | "all">("all");
  const [query, setQuery] = useState("");

  const activeCount = useMemo(() => rows.filter((r) => r.isActive).length, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (activeClass !== "all" && r.className !== activeClass) return false;
      if (!q) return true;
      return r.fullName.toLowerCase().includes(q) || (r.nickname?.toLowerCase().includes(q) ?? false);
    });
  }, [rows, activeClass, query]);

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
      gsap.from("[data-row]", {
        opacity: 0,
        y: 10,
        duration: 0.45,
        stagger: 0.03,
        ease: "power3.out",
        delay: 0.1,
        clearProps: "opacity,transform",
      });
    },
    { scope: root, dependencies: [activeClass] },
  );

  return (
    <div ref={root} className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-32 text-light-on-surface">
      <header className="sticky top-0 z-20 border-b border-light-outline-variant/70 bg-light-surface/90 px-page-margin pb-gutter-md pt-gutter-md backdrop-blur-md">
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
              <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em]">Data Anak</h1>
              <p className="truncate text-[13px] text-light-on-surface-variant">Ketuk nama anak untuk lihat profil</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-light-secondary-container px-gutter-md py-gutter-xs text-label-md tabular-nums text-light-on-secondary-container">
            {activeCount} anak
          </span>
        </div>

        <div className="relative mt-gutter-md">
          <Search
            size={18}
            aria-hidden
            className="pointer-events-none absolute left-gutter-lg top-1/2 -translate-y-1/2 text-light-on-surface-variant"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari nama atau panggilan anak"
            placeholder="Cari nama atau panggilan"
            className="h-11 w-full rounded-field border border-light-outline-variant bg-light-surface-container-lowest pl-11 pr-gutter-lg text-body-md placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary/20"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter kelas"
          className="-mx-page-margin mt-gutter-md flex items-center gap-gutter-sm overflow-x-auto px-page-margin [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {(["all", ...CLASSES] as const).map((c) => {
            const selected = activeClass === c;
            return (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveClass(c)}
                className={`shrink-0 rounded-full px-gutter-lg py-gutter-sm text-label-lg transition-colors duration-200 ${
                  selected
                    ? "bg-light-primary text-light-on-primary"
                    : "border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                }`}
              >
                {c === "all" ? "Semua" : c}
              </button>
            );
          })}
        </div>
      </header>

      <main className="px-page-margin pt-gutter-lg">
        <Link
          data-head
          href="/children/new"
          className="flex items-center gap-gutter-md rounded-lg bg-light-primary px-gutter-lg py-gutter-md text-light-on-primary transition duration-200 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-primary-container">
            <UserPlus size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-label-lg">Tambah anak baru</span>
            <span className="block text-label-md font-normal text-light-on-primary-container">
              Daftarkan anak ke Sekolah Minggu
            </span>
          </span>
          <ChevronRight size={18} aria-hidden />
        </Link>

        <p data-head className="mt-gutter-lg text-label-md tabular-nums text-light-on-surface-variant" aria-live="polite">
          Menampilkan {filtered.length} anak
        </p>

        {filtered.length === 0 ? (
          <div className="mt-gutter-md rounded-lg border border-dashed border-light-outline-variant px-gutter-lg py-gutter-xl text-center">
            <p className="font-headline text-[16px] font-bold">Nama anak tidak ditemukan</p>
            <p className="mt-gutter-xs text-body-md text-light-on-surface-variant">
              Coba ubah kata kunci atau filter kelasnya.
            </p>
          </div>
        ) : (
          <ul className="mt-gutter-md flex flex-col gap-gutter-sm">
            {filtered.map((r) => (
              <li key={r.id} data-row>
                <Link
                  href={`/children/${r.id}`}
                  className="flex items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-md transition-colors duration-200 hover:border-light-primary hover:bg-light-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  {r.photoUrl ? (
                    <Image
                      src={r.photoUrl}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className={`size-11 shrink-0 rounded-full object-cover ${r.isActive ? "" : "opacity-60 grayscale"}`}
                    />
                  ) : (
                    <span
                      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full text-label-lg ${
                        r.isActive
                          ? "bg-light-primary-soft text-light-on-primary-soft"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {initialsOf(r.fullName)}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-gutter-sm">
                      <p
                        className={`truncate text-body-md font-medium ${
                          r.isActive ? "text-light-on-surface" : "text-light-on-surface-variant"
                        }`}
                      >
                        {r.fullName}
                      </p>
                      {!r.isActive && (
                        <span className="shrink-0 rounded-full bg-light-surface-container px-gutter-sm py-gutter-xs text-label-md text-light-on-surface-variant">
                          Nonaktif
                        </span>
                      )}
                    </div>
                    <p className="mt-gutter-xs truncate text-label-md font-normal text-light-on-surface-variant">
                      {r.nickname ? `${r.nickname} · ` : ""}
                      {r.age} thn · {r.birthLabel}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-gutter-xs text-light-primary">
                    <span className="text-label-md">{r.className}</span>
                    <ChevronRight size={18} aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}