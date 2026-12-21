"use client";

import { useEffect, useState } from "react";
import {
  sendTestNotificationAction,
  subscribePushAction,
  unsubscribePushAction,
} from "@/lib/actions/push";

type State = "checking" | "unsupported" | "install" | "denied" | "off" | "on";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const HINTS: Record<State, string> = {
  checking: "",
  unsupported: "Browser ini belum mendukung notifikasi.",
  install:
    "Di iPhone, tambahkan aplikasi ke Layar Utama dulu (Bagikan, lalu Tambah ke Layar Utama), lalu buka dari ikonnya.",
  denied: "Notifikasi diblokir di pengaturan browser. Izinkan lagi lewat pengaturan situs, lalu muat ulang halaman.",
  off: "Dapat pengingat saat ada anak atau guru berulang tahun, dikirim sekitar tengah malam.",
  on: "Aktif di perangkat ini.",
};

export default function NotificationToggle() {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const ua = navigator.userAgent;
      const isIOS =
        /iphone|ipad|ipod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true;
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

      let next: State;
      if (!supported) next = isIOS && !standalone ? "install" : "unsupported";
      else if (Notification.permission === "denied") next = "denied";
      else {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        next = sub ? "on" : "off";
      }
      if (!cancelled) setState(next);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }

      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(PUBLIC_KEY),
        }));

      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error("Langganan tidak lengkap");

      const res = await subscribePushAction({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      });
      if (!res.ok) {
        await sub.unsubscribe();
        setMessage(res.error);
        return;
      }
      setState("on");
    } catch {
      setMessage("Gagal mengaktifkan notifikasi. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await unsubscribePushAction({ endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setMessage("Gagal mematikan notifikasi. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMessage(null);
    const res = await sendTestNotificationAction();
    setMessage(res.ok ? "Tes terkirim. Cek notifikasi di perangkat ini." : res.error);
    setBusy(false);
  }

  const on = state === "on";
  const canToggle = state === "on" || state === "off";

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="min-w-0">
          <p id="notif-label" className="font-label text-label-lg">Pengingat ulang tahun</p>
          <p className="text-[13px] text-light-on-surface-variant">{HINTS[state]}</p>
        </div>
        {canToggle && (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby="notif-label"
            disabled={busy}
            onClick={on ? disable : enable}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 ${
              on ? "bg-light-primary" : "bg-light-outline-variant"
            }`}
          >
            <span
              className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition-transform duration-200 ${
                on ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        )}
      </div>

      {on && (
        <button
          type="button"
          onClick={test}
          disabled={busy}
          className="self-start rounded-sm px-gutter-xs font-label text-label-lg text-light-primary hover:underline focus-visible:outline-2 focus-visible:outline-light-primary disabled:opacity-60"
        >
          Kirim notifikasi tes
        </button>
      )}

      {message && (
        <p role="status" className="text-[13px] text-light-on-surface-variant">
          {message}
        </p>
      )}
    </div>
  );
}