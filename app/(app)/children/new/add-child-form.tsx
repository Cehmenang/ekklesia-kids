"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AlertCircle, ArrowLeft, Camera, CheckCircle2 } from "lucide-react";
import { createChild } from "@/lib/actions/children";
import { compressImage, uploadChildPhoto } from "@/lib/upload-client";
import { ageFromBirthDate, classForAge } from "@/lib/age-class";
import { prefersReducedMotion } from "@/lib/motion";
import { Field, FormSection, TextArea } from "@/components/form-fields";
import { useRouter } from "next/navigation";

gsap.registerPlugin(useGSAP);

type Gender = "MALE" | "FEMALE";
type Photo = { blob: Blob; previewUrl: string };
type Status = { id: number; type: "success" | "error"; text: string };
type Uploaded = { blob: Blob; url: string; publicId: string };

function StatusBar({ status }: { status: Status }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(ref.current, { y: 10, opacity: 0, duration: 0.35, ease: "power3.out" });
    },
    { scope: ref }
  );

  const isError = status.type === "error";
  return (
    <div
      ref={ref}
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-gutter-sm rounded-field border px-gutter-md py-gutter-sm font-label text-label-md ${
        isError
          ? "border-light-error bg-light-error-container text-light-on-error-container"
          : "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
      }`}
    >
      {isError ? (
        <AlertCircle size={16} className="mt-px shrink-0" aria-hidden />
      ) : (
        <CheckCircle2 size={16} className="mt-px shrink-0" aria-hidden />
      )}
      <span>{status.text}</span>
    </div>
  );
}

export default function AddChildForm() {
  const root = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const uploaded = useRef<Uploaded | null>(null);
  const router = useRouter();
  const [redirecting, setRedirecting] = useState(false);

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [gender, setGender] = useState<Gender | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [birth, setBirth] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [pending, startTransition] = useTransition();

  const classText = (() => {
    if (!birth) return "";
    const age = ageFromBirthDate(birth);
    return age < 0 ? "" : `Masuk kelas ${classForAge(age)} (${age} tahun)`;
  })();

  // Gerakan hanya sebagai respons atas aksi pengguna
  useGSAP(
    () => {
      if (!photo || prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-photo-preview]",
        { scale: 0.85, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.4, ease: "power3.out" }
      );
    },
    { scope: root, dependencies: [photo?.previewUrl] }
  );

  useGSAP(
    () => {
      if (!classText || prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-class-hint]",
        { opacity: 0, y: 4 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    },
    { scope: root, dependencies: [classText] }
  );

  // Pesan sukses hilang sendiri
  useEffect(() => {
    if (status?.type !== "success") return;
    const t = setTimeout(() => setStatus(null), 5000);
    return () => clearTimeout(t);
  }, [status]);

  function showError(text: string) {
    setStatus({ id: Date.now(), type: "error", text });
  }

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    uploaded.current = null;
  }

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) return showError("File harus berupa gambar (JPG atau PNG).");
    if (file.size > 20 * 1024 * 1024) return showError("Ukuran foto terlalu besar. Maksimal 20 MB.");

    setCompressing(true);
    try {
      const blob = await compressImage(file);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      setPhoto({ blob, previewUrl: URL.createObjectURL(blob) });
      uploaded.current = null;
    } catch {
      showError("Foto tidak bisa diproses. Coba pilih foto lain.");
    } finally {
      setCompressing(false);
    }
  }

  function resetForm(form: HTMLFormElement) {
    form.reset();
    clearPhoto();
    setGender(null);
    setIsActive(true);
    setBirth("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set("gender", gender ?? "");
    formData.set("isActive", String(isActive));
    setStatus(null);

    startTransition(async () => {
      if (photo) {
        try {
          let up = uploaded.current;
          if (!up || up.blob !== photo.blob) {
            const res = await uploadChildPhoto(photo.blob);
            up = { blob: photo.blob, ...res };
            uploaded.current = up; // kalau validasi gagal dan dicoba lagi, foto nggak diunggah ulang
          }
          formData.set("photoUrl", up.url);
          formData.set("photoPublicId", up.publicId);
        } catch {
          showError("Foto gagal diunggah. Periksa koneksi lalu coba lagi, atau hapus foto dan simpan tanpa foto.");
          return;
        }
      }

      try {
        const result = await createChild(formData);
        if (!result.ok) return showError(result.error);

        setStatus({ id: Date.now(), type: "success", text: `Data ${result.name} tersimpan.` });
        setRedirecting(true);
        router.push("/children");
      } catch {
        showError("Data belum tersimpan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  const genderBtn = (value: Gender, label: string) => (
    <button
      type="button"
      aria-pressed={gender === value}
      onClick={() => setGender((g) => (g === value ? null : value))}
      className={`rounded-field border py-gutter-md font-label text-label-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-light-primary ${
        gender === value
          ? "border-light-primary bg-light-primary-soft text-light-on-primary-soft"
          : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline"
      }`}
    >
      {label}
    </button>
  );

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
          <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em]">Tambah anak</h1>
          <p className="text-[13px] text-light-on-surface-variant">Data anak baru Sekolah Minggu</p>
        </div>
      </header>

      <form id="add-child-form" ref={formRef} onSubmit={onSubmit} className="px-page-margin">
        {/* Foto */}
        <div className="flex items-center gap-gutter-lg py-gutter-xl">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              data-photo-preview
              src={photo.previewUrl}
              alt="Pratinjau foto anak"
              className="h-16 w-16 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-dashed border-light-outline text-light-on-surface-variant">
              <Camera size={22} aria-hidden />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="font-semibold">Foto anak</p>
            <p className="text-[13px] text-light-on-surface-variant">
              {compressing
                ? "Memproses foto..."
                : photo
                  ? "Diunggah saat disimpan."
                  : "Opsional. Dikecilkan otomatis."}
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {photo && (
              <button
                type="button"
                onClick={clearPhoto}
                className="rounded-field px-gutter-sm py-gutter-sm font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-error focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                Hapus
              </button>
            )}
            <label className="cursor-pointer rounded-field border border-light-outline-variant px-gutter-md py-gutter-sm font-label text-label-lg transition-colors hover:bg-light-surface-container has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-light-primary">
              {photo ? "Ganti" : "Pilih foto"}
              <input type="file" accept="image/*" onChange={onPickPhoto} className="sr-only" />
            </label>
          </div>
        </div>

        <FormSection title="Identitas">
          <Field label="Nama lengkap *" id="full-name" name="fullName" required autoComplete="off" placeholder="Contoh: Caleb Nathanael" />
          <Field label="Nama panggilan" id="nickname" name="nickname" autoComplete="off" placeholder="Contoh: Caleb" />

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Jenis kelamin</span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {genderBtn("MALE", "Laki-laki")}
              {genderBtn("FEMALE", "Perempuan")}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Field
              label="Tanggal lahir *"
              id="birth-date"
              name="birthDate"
              type="date"
              required
              onChange={(e) => setBirth(e.target.value)}
            />
            <p data-class-hint className="min-h-5 text-[13px] font-medium text-light-primary">
              {classText}
            </p>
          </div>
        </FormSection>

        <FormSection title="Orang tua dan alamat">
          <Field label="Nama orang tua / wali" id="parent-name" name="parentName" autoComplete="off" placeholder="Contoh: Ibu Ester" />
          <Field label="No. WhatsApp orang tua" id="parent-phone" name="parentPhone" type="tel" inputMode="tel" autoComplete="off" placeholder="0812 3456 7890" />
          <TextArea label="Alamat rumah" id="address" name="address" placeholder="Alamat singkat tempat tinggal anak" />
        </FormSection>

        <FormSection title="Catatan">
          <TextArea label="Catatan khusus" id="notes" name="notes" placeholder="Alergi makanan, info penjemputan, atau catatan guru" />

          <div className="flex items-center justify-between gap-gutter-md">
            <div className="min-w-0">
              <p id="active-label" className="font-label text-label-lg">Anak aktif</p>
              <p className="text-[13px] text-light-on-surface-variant">Tampil di daftar absensi mingguan</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              aria-labelledby="active-label"
              onClick={() => setIsActive((v) => !v)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                isActive ? "bg-light-primary" : "bg-light-outline-variant"
              }`}
            >
              <span
                className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform duration-200 ${
                  isActive ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </FormSection>
      </form>

      <div className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 flex-col gap-gutter-sm border-t border-light-outline-variant/70 bg-light-surface/95 px-page-margin pb-[calc(12px+env(safe-area-inset-bottom))] pt-gutter-md backdrop-blur-md">
        {status && <StatusBar key={status.id} status={status} />}
        <button
          type="submit"
          form="add-child-form"
          disabled={pending || compressing}
          className="w-full rounded-field bg-light-primary px-gutter-xl py-gutter-md font-label text-label-lg text-light-on-primary transition duration-150 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.98] disabled:opacity-70"
        >
          {pending ? (photo ? "Mengunggah dan menyimpan..." : "Menyimpan...") : "Simpan data anak"}
        </button>
      </div>
    </div>
  );
}