"use client";

import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Sun } from "lucide-react";
import { login, register } from "@/lib/actions/auth";
import { Field, Notice, PasswordField, SubmitButton } from "./fields";
import { Suspense, useActionState, useRef, useState } from "react";
import RegisteredNotice from "./registered-notice";

gsap.registerPlugin(useGSAP);

type Mode = "login" | "register";

const COPY = {
  login: {
    subtitle: "Masuk dengan akun guru untuk mulai mencatat kehadiran anak setiap Minggu.",
    prompt: "Belum punya akun guru?",
    switchLabel: "Daftar sekarang",
  },
  register: {
    subtitle: "Buat akun guru baru agar bisa mengakses daftar anak dan absensi mingguan.",
    prompt: "Sudah punya akun guru?",
    switchLabel: "Masuk di sini",
  },
} as const;

export default function AuthPanel() {
  const [mode, setMode] = useState<Mode>("login");
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);
  const [registerState, registerAction, registerPending] = useActionState(register, undefined);

  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const subtitle = useRef<HTMLParagraphElement>(null);
  const loginForm = useRef<HTMLFormElement>(null);
  const registerForm = useRef<HTMLFormElement>(null);
  const busy = useRef(false);

  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

        tl.from("[data-anim='header']", { yPercent: -100, duration: 0.8, ease: "power4.out" })
          .from("[data-anim='brand'] > *", { y: 14, opacity: 0, duration: 0.55, stagger: 0.08 }, "-=0.4")
          .from("[data-anim='subtitle']", { y: 10, opacity: 0, duration: 0.5 }, "-=0.35")
          .from("[data-anim='tabs']", { y: 16, opacity: 0, duration: 0.5 }, "-=0.3")
          .from("[data-anim='card']", { y: 28, opacity: 0, duration: 0.65 }, "-=0.35")
          .from("#panel-login .auth-field", { y: 12, opacity: 0, duration: 0.45, stagger: 0.07 }, "-=0.4")
          .from("[data-anim='footer']", { opacity: 0, duration: 0.5 }, "-=0.3");

        // ikon matahari berputar sangat pelan, nyaris tak terasa
        gsap.to("[data-anim='sun']", { rotate: 360, duration: 30, repeat: -1, ease: "none" });
      });

      return () => mm.revert();
    },
    { scope: root }
  );

  const switchMode = contextSafe((target: Mode) => {
    if (target === mode || busy.current) return;
    busy.current = true;

    const dir = target === "register" ? 1 : -1;
    const outgoing = (target === "register" ? loginForm : registerForm).current!;
    const incoming = (target === "register" ? registerForm : loginForm).current!;
    const body = card.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setMode(target);
      outgoing.hidden = true;
      incoming.hidden = false;
      gsap.set(pill.current, { xPercent: target === "register" ? 100 : 0 });
      busy.current = false;
      return;
    }

    const fromHeight = body.offsetHeight;
    gsap.set(body, { height: fromHeight });

    const tl = gsap.timeline();

    // 1) pill geser, subtitle & form lama memudar
    tl.to(pill.current, { xPercent: target === "register" ? 100 : 0, duration: 0.5, ease: "power3.inOut" }, 0)
      .to(subtitle.current, { opacity: 0, y: -6, duration: 0.18, ease: "power2.in" }, 0)
      .to(outgoing, { opacity: 0, x: -20 * dir, duration: 0.22, ease: "power2.in" }, 0)
      // 2) tukar form, tinggi kartu mengalir ke ukuran baru, field masuk berurutan
      .add(() => {
        setMode(target);
        outgoing.hidden = true;
        gsap.set(outgoing, { clearProps: "opacity,transform" });
        incoming.hidden = false;

        const fields = incoming.querySelectorAll(".auth-field");
        gsap.set(fields, { opacity: 0, y: 12 });

        gsap.set(body, { height: "auto" });
        const toHeight = body.offsetHeight;
        gsap.set(body, { height: fromHeight });

        gsap.to(body, { height: toHeight, duration: 0.45, ease: "power3.inOut", clearProps: "height" });
        gsap.fromTo(
          subtitle.current,
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }
        );
        gsap.to(fields, {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.06,
          delay: 0.1,
          ease: "power3.out",
          onComplete: () => {
            busy.current = false;
          },
        });
      }, 0.22);
  });

  const tabClass = (active: boolean) =>
    `relative z-10 rounded-full px-gutter-md py-gutter-sm text-center font-label text-label-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
      active ? "text-light-primary" : "text-light-on-surface-variant"
    }`;

  return (
    <div ref={root} className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-light-surface">
      {/* Header */}
      <header
        data-anim="header"
        className="flex flex-col gap-gutter-md rounded-b-xl bg-light-primary px-page-margin pb-gutter-xl pt-gutter-xl text-light-on-primary"
      >
        <div data-anim="brand" className="flex items-center gap-gutter-md">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container">
            <Sun data-anim="sun" size={26} fill="currentColor" aria-hidden />
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-md text-light-on-primary-container">Masuk sebagai Guru</span>
            <h1 className="font-headline text-headline-lg">Ekklesia Kids</h1>
          </div>
        </div>
        <div data-anim="subtitle">
          <p ref={subtitle} className="font-body text-body-md text-light-on-primary-container text-pretty">
            {COPY[mode].subtitle}
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-gutter-lg px-page-margin py-gutter-xl">
        {/* Switcher */}
        <div
          data-anim="tabs"
          role="tablist"
          aria-label="Pilih masuk atau daftar akun guru"
          className="relative grid grid-cols-2 rounded-full border border-light-outline-variant bg-light-surface-container p-gutter-xs"
        >
          <div
            ref={pill}
            aria-hidden
            className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full border border-light-outline-variant bg-light-surface-container-lowest"
          />
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            aria-controls="panel-login"
            onClick={() => switchMode("login")}
            className={tabClass(mode === "login")}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            aria-controls="panel-register"
            onClick={() => switchMode("register")}
            className={tabClass(mode === "register")}
          >
            Daftar
          </button>
        </div>

        {/* Card */}
        <section
          ref={card}
          data-anim="card"
          aria-label="Formulir akun guru"
          className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg"
        >
          <form
            ref={loginForm}
            id="panel-login"
            role="tabpanel"
            action={loginAction}
            className="flex flex-col gap-gutter-md"
          >
            <Suspense fallback={null}>
                <RegisteredNotice />
            </Suspense>
            {loginState?.error && <Notice tone="error">{loginState.error}</Notice>}

            <Field label="Email" id="login-email" name="email" type="email" required autoComplete="email" placeholder="guru@gereja.org" />
            <PasswordField label="Password" id="login-password" name="password" required autoComplete="current-password" placeholder="Masukkan password" />
            <SubmitButton pending={loginPending} idle="Masuk ke Absensi" busy="Memproses..." />
          </form>

          <form
            ref={registerForm}
            id="panel-register"
            role="tabpanel"
            action={registerAction}
            hidden
            className="flex flex-col gap-gutter-md"
          >
            {registerState?.error && <Notice tone="error">{registerState.error}</Notice>}

            <Field label="Nama" id="reg-name" name="name" type="text" required autoComplete="name" placeholder="Kak Clara" />
            <Field label="Email" id="reg-email" name="email" type="email" required autoComplete="email" placeholder="clara@gereja.org" />
            <PasswordField label="Password" id="reg-password" name="password" required autoComplete="new-password" placeholder="Minimal 8 karakter" />
            <Field label="Kode undangan" id="reg-invite" name="inviteCode" type="text" required autoComplete="off" placeholder="Dari koordinator guru" />
            <SubmitButton pending={registerPending} idle="Buat Akun Guru" busy="Membuat akun..." />
          </form>
        </section>

        {/* Footer switch */}
        <div data-anim="footer" className="flex items-center justify-center gap-gutter-xs">
          <span className="font-body text-body-md text-light-on-surface-variant">{COPY[mode].prompt}</span>
          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "register" : "login")}
            className="rounded-sm px-gutter-xs font-label text-label-lg text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            {COPY[mode].switchLabel}
          </button>
        </div>
      </main>
    </div>
  );
}