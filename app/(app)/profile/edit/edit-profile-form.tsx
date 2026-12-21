"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowLeft, Camera } from "lucide-react";
import { updateProfileAction } from "@/lib/actions/profile";
import { compressImage, uploadPhoto } from "@/lib/upload-client";
import { ageFromBirthDate } from "@/lib/age-class";
import { childPhotoUrl } from "@/lib/cloudinary-url";
import { prefersReducedMotion } from "@/lib/motion";
import { Field, FormSection, PasswordField } from "@/components/form-fields";
import StatusBar, { type Status } from "@/components/status-bar";
import NotificationToggle from "./notification-toggle";

gsap.registerPlugin(useGSAP);

type Gender = "MALE" | "FEMALE";
type Initial = {
  name: string;
  nickname: string;
  email: string;
  gender: Gender | null;
  birthDate: string;
  phone: string;
  photoUrl: string | null;
};
type NewPhoto = { blob: Blob; previewUrl: string };
type Uploaded = { blob: Blob; url: string; publicId: string };

// Kolom "Password saat ini" membuka dengan tinggi yang dianimasikan
function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(ref.current, {
        height: 0,
        opacity: 0,
        duration: 0.35,
        ease: "power3.out",
        clearProps: "height,opacity",
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className="-mx-1 -my-1 overflow-hidden px-1 py-1">
      {children}
    </div>
  );
}

export default function EditProfileForm({ initial }: { initial: Initial }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const uploaded = useRef<Uploaded | null>(null);

  const [photo, setPhoto] = useState<NewPhoto | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [gender, setGender] = useState<Gender | null>(initial.gender);
  const [birth, setBirth] = useState(initial.birthDate);
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [pending, startTransition] = useTransition();

  const originalThumb = childPhotoUrl(initial.photoUrl, 128);
  const shownUrl = photo ? photo.previewUrl : removePhoto ? null : originalThumb;
  const initials = initial.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  const ageText = (() => {
    if (!birth) return "";
    const age = ageFromBirthDate(birth);
    return age < 0 ? "" : `Umur ${age} tahun`;
  })();

  useGSAP(
    () => {
      if (!shownUrl || prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-photo]",
        { scale: 0.85, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.4, ease: "power3.out" }
      );
    },
    { scope: root, dependencies: [photo?.previewUrl] }
  );

  useGSAP(
    () => {
      if (!ageText || prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-age]",
        { opacity: 0, y: 4 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    },
    { scope: root, dependencies: [ageText] }
  );

  function showError(text: string) {
    setStatus({ id: Date.now(), type: "error", text });
  }

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    uploaded.current = null;
    setRemovePhoto(true);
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
      setRemovePhoto(false);
      uploaded.current = null;
    } catch {
      showError("Foto tidak bisa diproses. Coba pilih foto lain.");
    } finally {
      setCompressing(false);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("gender", gender ?? "");
    formData.set("removePhoto", String(removePhoto && !photo));
    setStatus(null);

    startTransition(async () => {
      if (photo) {
        try {
          let up = uploaded.current;
          if (!up || up.blob !== photo.blob) {
            const res = await uploadPhoto(photo.blob, "teachers");
            up = { blob: photo.blob, ...res };
            uploaded.current = up; // kalau validasi gagal dan dicoba lagi, foto nggak diunggah ulang
          }
          formData.set("photoUrl", up.url);
          formData.set("photoPublicId", up.publicId);
        } catch {
          showError("Foto gagal diunggah. Periksa koneksi lalu coba lagi, atau simpan tanpa mengganti foto.");
          return;
        }
      }

      try {
        const result = await updateProfileAction(formData);

        // Email atau password berubah: server sudah mengarahkan ke halaman login
        if (!result) return;

        if (!result.ok) return showError(result.error);

        setRedirecting(true);
        router.push("/teachers");
      } catch {
        showError("Profil belum tersimpan. Periksa koneksi lalu coba lagi.");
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
          href="/teachers"
          aria-label="Kembali ke daftar guru"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em]">Edit profil</h1>
          <p className="text-[13px] text-light-on-surface-variant">Perbarui data akun saya</p>
        </div>
      </header>

      <form id="edit-profile-form" onSubmit={onSubmit} className="px-page-margin">
        {/* Foto */}
        <div className="flex items-center gap-gutter-lg py-gutter-xl">
          {shownUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              data-photo
              src={shownUrl}
              alt="Foto profil"
              className="h-16 w-16 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-light-outline text-[18px] font-bold text-light-on-surface-variant">
              {initials || <Camera size={22} aria-hidden />}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="font-semibold">Foto profil</p>
            <p className="text-[13px] text-light-on-surface-variant">
              {compressing ? "Memproses foto..." : photo ? "Diunggah saat disimpan." : "Opsional. Dikecilkan otomatis."}
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {shownUrl && (
              <button
                type="button"
                onClick={clearPhoto}
                className="rounded-field px-gutter-sm py-gutter-sm font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-error focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                Hapus
              </button>
            )}
            <label className="cursor-pointer rounded-field border border-light-outline-variant px-gutter-md py-gutter-sm font-label text-label-lg transition-colors hover:bg-light-surface-container has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-light-primary">
              {shownUrl ? "Ganti" : "Pilih foto"}
              <input type="file" accept="image/*" onChange={onPickPhoto} className="sr-only" />
            </label>
          </div>
        </div>

        <FormSection title="Identitas">
          <Field label="Nama lengkap *" id="name" name="name" required autoComplete="name" defaultValue={initial.name} />
          <Field label="Nama panggilan" id="nickname" name="nickname" autoComplete="off" defaultValue={initial.nickname} placeholder="Contoh: Kak Clara" />

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface">Jenis kelamin</span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {genderBtn("MALE", "Laki-laki")}
              {genderBtn("FEMALE", "Perempuan")}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <Field
              label="Tanggal lahir"
              id="birthDate"
              name="birthDate"
              type="date"
              defaultValue={initial.birthDate}
              onChange={(e) => setBirth(e.target.value)}
            />
            <p data-age className="min-h-5 text-[13px] font-medium text-light-primary">
              {ageText}
            </p>
          </div>
        </FormSection>

        <FormSection title="Notifikasi">
            <NotificationToggle />
        </FormSection>

        <FormSection title="Kontak dan akun">
          <Field label="Email *" id="email" name="email" type="email" required autoComplete="email" defaultValue={initial.email} />
          <Field label="No. WhatsApp / telepon" id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={initial.phone} placeholder="0812 3456 7890" />

          <PasswordField
            label="Password baru (opsional)"
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="Kosongkan kalau tidak diganti"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          {newPassword.length > 0 && (
            <Reveal>
              <PasswordField
                label="Password saat ini *"
                id="currentPassword"
                name="currentPassword"
                autoComplete="current-password"
                required
              />
            </Reveal>
          )}

          <p className="text-[13px] text-light-on-surface-variant">
            Kalau email atau password diganti, kamu akan diminta masuk ulang.
          </p>
        </FormSection>
      </form>

      <div className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 flex-col gap-gutter-sm border-t border-light-outline-variant/70 bg-light-surface/95 px-page-margin pb-[calc(12px+env(safe-area-inset-bottom))] pt-gutter-md backdrop-blur-md">
        {status && <StatusBar key={status.id} status={status} />}
        <button
          type="submit"
          form="edit-profile-form"
          disabled={pending || compressing || redirecting}
          className="w-full rounded-field bg-light-primary px-gutter-xl py-gutter-md font-label text-label-lg text-light-on-primary transition duration-150 hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:scale-[0.98] disabled:opacity-70"
        >
          {pending || redirecting ? (photo ? "Mengunggah dan menyimpan..." : "Menyimpan...") : "Simpan perubahan"}
        </button>
      </div>
    </div>
  );
}