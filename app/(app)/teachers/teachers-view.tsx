"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ChevronDown, MessageCircle, Pencil, Search } from "lucide-react";
import { setTeacherActiveAction } from "@/lib/actions/profile";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

export type TeacherItem = {
  id: string;
  name: string;
  nickname: string | null;
  email: string;
  phone: string | null;
  gender: "MALE" | "FEMALE" | null;
  age: number | null;
  photo: string | null;
  isActive: boolean;
  joined: string;
};

type Filter = "all" | "active" | "inactive";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const GENDER_LABEL = { MALE: "Laki-laki", FEMALE: "Perempuan" } as const;

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function waLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  return `https://wa.me/${digits}`;
}

function Avatar({
  item,
  className,
  ring,
}: {
  item: TeacherItem;
  className: string;
  ring?: boolean;
}) {
  const base = `${className} shrink-0 rounded-full`;
  if (item.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.photo}
        alt=""
        className={`${base} object-cover ${item.isActive ? "" : "opacity-50 grayscale"}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${base} flex items-center justify-center text-[14px] font-bold ${
        ring
          ? "border border-white/40 text-white"
          : item.isActive
            ? "bg-light-primary-soft text-light-on-primary-soft"
            : "bg-light-surface-container text-light-on-surface-variant"
      }`}
    >
      {initialsOf(item.name)}
    </span>
  );
}

// Buka-tutup dengan tinggi yang dianimasikan
function Collapse({ open, id, children }: { open: boolean; id: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const to = { height: open ? "auto" : 0, opacity: open ? 1 : 0 };
      if (prefersReducedMotion()) gsap.set(el, to);
      else gsap.to(el, { ...to, duration: 0.35, ease: "power3.inOut" });
    },
    { dependencies: [open] }
  );

  return (
    <div
      ref={ref}
      id={id}
      inert={!open}
      aria-hidden={!open}
      style={{ height: 0, opacity: 0 }}
      className="overflow-hidden"
    >
      {children}
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-light-on-surface-variant">{label}</dt>
      <dd className="min-w-0 break-words text-light-on-surface">{children}</dd>
    </>
  );
}

const empty = <span className="text-light-on-surface-variant">Belum diisi</span>;

function TeacherRow({
  item,
  onChanged,
}: {
  item: TeacherItem;
  onChanged: (id: string, active: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panelId = `teacher-${item.id}`;

  function toggleOpen() {
    setOpen((v) => !v);
    setConfirming(false);
    setError(null);
  }

  function changeActive() {
    const next = !item.isActive;
    if (!next && !confirming) {
      setConfirming(true);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await setTeacherActiveAction({ teacherId: item.id, active: next });
      setConfirming(false);
      if (!res.ok) return setError(res.error);
      onChanged(item.id, next);
    });
  }

  return (
    <li>
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-gutter-md py-gutter-md text-left focus-visible:outline-2 focus-visible:outline-light-primary"
      >
        <Avatar item={item} className="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-gutter-sm">
            <span className={`truncate text-base font-semibold ${item.isActive ? "" : "text-light-on-surface-variant"}`}>
              {item.name}
            </span>
            {!item.isActive && (
              <span className="rounded-full bg-light-surface-container px-gutter-sm py-px font-label text-label-md text-light-on-surface-variant">
                Nonaktif
              </span>
            )}
          </div>
          <p className="truncate text-[13px] text-light-on-surface-variant">{item.nickname ?? item.email}</p>
        </div>
        <ChevronDown
          size={18}
          aria-hidden
          className={`shrink-0 text-light-on-surface-variant transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <Collapse open={open} id={panelId}>
        <div className="pb-gutter-lg pl-[56px]">
          <dl className="grid grid-cols-[88px_1fr] gap-y-gutter-sm text-[13px]">
            <Detail label="Email">
              <a href={`mailto:${item.email}`} className="underline underline-offset-4">
                {item.email}
              </a>
            </Detail>
            <Detail label="Telepon">{item.phone ?? empty}</Detail>
            <Detail label="Umur">{item.age !== null ? `${item.age} tahun` : empty}</Detail>
            <Detail label="Jenis kelamin">{item.gender ? GENDER_LABEL[item.gender] : empty}</Detail>
            <Detail label="Bergabung">{item.joined}</Detail>
          </dl>

          <div className="mt-gutter-lg flex flex-wrap items-center gap-gutter-sm">
            {item.phone && (
              <a
                href={waLink(item.phone)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-gutter-xs rounded-field border border-light-outline-variant px-gutter-md py-gutter-sm font-label text-label-lg transition-colors hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <MessageCircle size={16} aria-hidden />
                Chat WhatsApp
              </a>
            )}

            {item.isActive && confirming ? (
              <>
                <button
                  type="button"
                  onClick={changeActive}
                  disabled={pending}
                  className="rounded-field bg-light-error px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-error transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error disabled:opacity-70"
                >
                  {pending ? "Memproses..." : "Ya, nonaktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-field px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  Batal
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={changeActive}
                disabled={pending}
                className="rounded-field px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface focus-visible:outline-2 focus-visible:outline-light-primary disabled:opacity-70"
              >
                {pending ? "Memproses..." : item.isActive ? "Nonaktifkan" : "Aktifkan kembali"}
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-gutter-sm text-[13px] text-light-error">
              {error}
            </p>
          )}
        </div>
      </Collapse>
    </li>
  );
}

export default function TeachersView({
  me,
  others,
  total,
}: {
  me: TeacherItem;
  others: TeacherItem[];
  total: number;
}) {
  const [items, setItems] = useState(others);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((t) => {
      const statusOk = filter === "all" || (filter === "active" ? t.isActive : !t.isActive);
      const queryOk =
        q === "" ||
        t.name.toLowerCase().includes(q) ||
        (t.nickname?.toLowerCase().includes(q) ?? false) ||
        t.email.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [items, filter, query]);

  function onChanged(id: string, active: boolean) {
    setItems((prev) => prev.map((t) => (t.id === id ? { ...t, isActive: active } : t)));
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-36">
      <header className="sticky top-0 z-20 border-b border-light-outline-variant/70 bg-light-surface/90 px-page-margin pb-gutter-md pt-gutter-lg backdrop-blur-md">
        <div className="flex items-baseline justify-between">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Daftar guru</h1>
          <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">{total} guru</span>
        </div>

        <div role="search" className="relative mt-gutter-md">
          <Search
            size={18}
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari nama atau panggilan guru"
            placeholder="Cari nama atau panggilan guru"
            className="w-full rounded-field border border-light-outline-variant bg-light-surface-container-lowest py-gutter-md pl-10 pr-gutter-md font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </div>

        <div className="mt-gutter-md flex gap-gutter-sm">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full border px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                filter === f.value
                  ? "border-light-primary bg-light-primary text-light-on-primary"
                  : "border-light-outline-variant text-light-on-surface-variant hover:border-light-outline"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <main className="px-page-margin pt-gutter-lg">
        <section aria-label="Akun saya">
          <Link
            href="/profile/edit"
            className="flex items-center gap-gutter-lg rounded-xl bg-light-primary p-gutter-lg text-light-on-primary transition-colors hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <Avatar item={me} className="h-12 w-12" ring />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold">{me.name}</p>
              <p className="truncate text-[13px] text-light-on-primary-container">{me.nickname ?? me.email}</p>
            </div>
            <span className="flex shrink-0 items-center gap-gutter-xs rounded-full bg-light-secondary-container px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-secondary-container">
              <Pencil size={14} aria-hidden />
              Edit profil
            </span>
          </Link>
        </section>

        <section aria-label="Guru lainnya" className="mt-gutter-xl">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[18px] font-bold tracking-[-0.01em]">Guru lainnya</h2>
            <span className="font-label text-label-md tabular-nums text-light-on-surface-variant">
              Menampilkan {visible.length} guru
            </span>
          </div>

          {visible.length > 0 ? (
            <ul className="mt-gutter-sm divide-y divide-light-outline-variant/60">
              {visible.map((t) => (
                <TeacherRow key={t.id} item={t} onChanged={onChanged} />
              ))}
            </ul>
          ) : (
            <p className="mt-gutter-lg text-body-md text-light-on-surface-variant">
              {items.length === 0
                ? "Belum ada guru lain yang terdaftar."
                : "Guru tidak ditemukan. Coba ubah kata kunci atau filter statusnya."}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}