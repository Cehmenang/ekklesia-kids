"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { BookOpen, GraduationCap, LayoutDashboard, PencilIcon, Users } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

const TABS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/attendance", label: "Buku Absen", icon: BookOpen },
  { href: "/children", label: "Data Anak", icon: Users },
  { href: "/teachers", label: "Daftar Guru", icon: GraduationCap },
] as const;

export default function AppNav() {
  const pathname = usePathname();
  const activeIndex = TABS.findIndex((t) => t.href === pathname);
  const visible = activeIndex !== -1; // nav hanya tampil di halaman list

  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const placed = useRef(false);
  const shownBefore = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  // Posisikan penanda kuning di belakang item aktif
  const placePill = (animate: boolean) => {
    const pill = pillRef.current;
    const link = linkRefs.current[activeIndex];
    if (!pill || !link) return false;

    const target = {
      x: link.offsetLeft,
      y: link.offsetTop,
      width: link.offsetWidth,
      height: link.offsetHeight,
      opacity: 1,
    };
    if (animate && !prefersReducedMotion()) {
      gsap.to(pill, { ...target, duration: 0.5, ease: "power3.inOut" });
    } else {
      gsap.set(pill, target);
    }
    return true;
  };

  useGSAP(
    () => {
      if (placePill(placed.current)) placed.current = true;
    },
    { dependencies: [activeIndex], scope: navRef }
  );

  useEffect(() => {
    const onResize = () => placePill(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  });

  // Nav naik saat masuk halaman list, turun saat masuk halaman form
  useGSAP(
    () => {
      const el = navRef.current;
      if (!el) return;

      if (prefersReducedMotion()) {
        gsap.set(el, { opacity: visible ? 1 : 0, y: 0 });
        return;
      }

      if (visible) {
        // Di dashboard, tunggu animasi pembuka selesai dulu
        const delay = pathname === "/" && !shownBefore.current ? 1.0 : 0;
        shownBefore.current = true;
        gsap.fromTo(
          el,
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", delay }
        );
      } else {
        gsap.to(el, { opacity: 0, y: 24, duration: 0.3, ease: "power2.in" });
      }
    },
    { dependencies: [visible] }
  );

  return (
    <nav
      ref={navRef}
      aria-label="Menu utama"
      aria-hidden={!visible}
      inert={!visible}
      className={`fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-30 w-[calc(100%-32px)] max-w-[400px] -translate-x-1/2 rounded-[22px] bg-light-inverse-surface/95 p-1.5 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.45)] backdrop-blur-md ${
        visible ? "motion-safe:opacity-0" : "pointer-events-none opacity-0"
      }`}
    >
      <div className="relative">
        <span
          ref={pillRef}
          aria-hidden
          className="absolute left-0 top-0 rounded-2xl bg-light-secondary-container opacity-0"
        />
        <ul className="relative grid grid-cols-4 gap-1">
          {TABS.map(({ href, label, icon: Icon }, i) => {
            const active = i === activeIndex;
            return (
              <li key={href}>
                <Link
                  href={href}
                  ref={(el) => {
                    linkRefs.current[i] = el;
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-center text-[11px] font-semibold leading-tight transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-light-secondary-container ${
                    active
                      ? `text-light-on-secondary-container ${ready ? "" : "bg-light-secondary-container"}`
                      : "text-light-inverse-on-surface/70 hover:bg-white/10 hover:text-light-inverse-on-surface"
                  }`}
                >
                  <Icon size={20} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}