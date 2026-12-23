"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { generateSessionAction } from "@/lib/actions/attendance";
import { SERVICE_TYPES, type ServiceTypeValue } from "@/lib/service-types";
import { prefersReducedMotion } from "@/lib/motion";
import { Field, FormSection, TextArea } from "@/components/form-fields";
import StatusBar, { type Status } from "@/components/status-bar";
import TeacherChecklist, { type TeacherOption } from "./teacher-checklist"; 
import SessionRolesFields, { type RolesValue } from "@/components/session-roles-fields";

gsap.registerPlugin(useGSAP);

export default function CreateSessionForm({
  defaultDate,
  teacherName,
  teachers, // BARU
  currentTeacherId, // BARU
}: {
  defaultDate: string;
  teacherName: string;
  teachers: TeacherOption[]; // BARU
  currentTeacherId: string; // BARU
}) {
  const root = useRef<HTMLDivElement>(null);
  const [date, setDate] = useState(defaultDate);
  const [serviceType, setServiceType] = useState<ServiceTypeValue>("BIASA");
  const [status, setStatus] = useState<Status | null>(null);
  const [pending, startTransition] = useTransition();
  const [roles, setRoles] = useState<RolesValue>({
    worshipLeaderId: "",
    sermonMode: "PER_CLASS",
    preacherId: "",
  });
  const modeTouched = useRef(false);

  function pickServiceType(value: ServiceTypeValue) {
    setServiceType(value);
    if (!modeTouched.current) {
      setRoles((r) => ({ ...r, sermonMode: value === "BIASA" ? "PER_CLASS" : "SINGLE" }));
    }
  }

  const yearText = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `Masuk ke tahun pelayanan ${date.slice(0, 4)}` : "";

  useGSAP(
    () => {
      if (!yearText || prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-year-hint]",
        { opacity: 0, y: 4 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    },
    { scope: root, dependencies: [yearText] }
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("serviceType", serviceType);
    formData.set("worshipLeaderId", roles.worshipLeaderId);
    formData.set("sermonMode", roles.sermonMode);
    formData.set("preacherId", roles.sermonMode === "SINGLE" ? roles.preacherId : "");
    setStatus(null);

    startTransition(async () => {
      const result = await generateSessionAction(formData);
      if (result?.error) setStatus({ id: Date.now(), type: "error", text: result.error });
    });
  }

  return (
    <div ref={root} className="mx-auto min-h-dvh w-full max-w-md bg-light-surface pb-44">
      <header className="sticky top-0 z-20 flex items-center gap-gutter-md border-b border-light-outline-variant/70 bg-light-surface/90 px-page-margin py-gutter-md backdrop-blur-md">
        <Link
          href="/"
          aria-label="Kembali ke dashboard"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em]">Buat sesi absen</h1>
          <p className="text-[13px] text-light-on-surface-variant">Langkah 1 dari 2: buat sesi ibadah</p>
        </div>
      </header>

      <form id="create-session-form" onSubmit={onSubmit} className="px-page-margin">
        <FormSection title="Jadwal dan jenis ibadah">
          <div className="flex flex-col gap-gutter-xs">
            <Field
              label="Tanggal ibadah *"
              id="session-date"
              name="date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <p className="text-[13px] text-light-on-surface-variant">
              Satu sesi per tanggal. Kalau tanggalnya sudah punya sesi, lembar absennya langsung dibuka.
            </p>
            <p data-year-hint className="min-h-5 text-[13px] font-medium text-light-primary">
              {yearText}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <span id="service-label" className="font-label text-label-md text-light-on-surface">
              Jenis ibadah
            </span>
            <div role="radiogroup" aria-labelledby="service-label" className="flex flex-wrap gap-gutter-sm">
              {SERVICE_TYPES.map((t) => {
                const selected = serviceType === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => pickServiceType(t.value)}
                    className={`flex items-center gap-gutter-sm rounded-full border px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                      selected
                        ? "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
                        : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline"
                    }`}
                  >
                    <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </FormSection>

        <TeacherChecklist teachers={teachers} currentTeacherId={currentTeacherId} />

        <FormSection title="Detail sesi">
          <Field
            label="Judul atau tema ibadah"
            id="session-title"
            name="title"
            autoComplete="off"
            placeholder="Contoh: Natal Sekolah Minggu"
          />
          <TextArea
            label="Catatan sesi"
            id="session-note"
            name="note"
            placeholder="Pembawa firman, ruang kelas, atau catatan lain"
          />
          <p className="border-t border-light-outline-variant/70 pt-gutter-lg text-[13px] text-light-on-surface-variant">
            Dibuat oleh <span className="font-semibold text-light-on-surface">{teacherName}</span>
          </p>
        </FormSection>

        <FormSection title="Petugas ibadah">
          <SessionRolesFields
            teachers={teachers}
            value={roles}
            onChange={setRoles}
            onModeTouched={() => {
              modeTouched.current = true;
            }}
          />
        </FormSection>
      </form>

      <div className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 flex-col gap-gutter-sm border-t border-light-outline-variant/70 bg-light-surface/95 px-page-margin pb-[calc(12px+env(safe-area-inset-bottom))] pt-gutter-md backdrop-blur-md">
        {status && <StatusBar key={status.id} status={status} />}
        <button
          type="submit"
          form="create-session-form"
          disabled={pending}
          className="flex w-full items-center justify-center gap-gutter-sm rounded-field bg-light-primary px-gutter-xl py-gutter-md font-label text-label-lg text-light-on-primary transition duration-150 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.98] disabled:opacity-70"
        >
          {pending ? "Membuat daftar absen..." : "Buat sesi dan mulai absen"}
          {!pending && <ArrowRight size={18} aria-hidden />}
        </button>
      </div>
    </div>
  );
}