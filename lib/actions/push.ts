"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2000).startsWith("https://"),
  keys: z.object({
    p256dh: z.string().min(1).max(500),
    auth: z.string().min(1).max(500),
  }),
});

export type PushResult = { ok: true } | { ok: false; error: string };

export async function subscribePushAction(
  input: z.infer<typeof subscriptionSchema>
): Promise<PushResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data notifikasi tidak valid." };

  const { endpoint, keys } = parsed.data;
  // Perangkat yang dipakai bergantian: endpoint pindah ke guru yang sedang login
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { teacherId: session.user.id, p256dh: keys.p256dh, auth: keys.auth },
    create: { teacherId: session.user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
  });
  return { ok: true };
}

export async function unsubscribePushAction(input: { endpoint: string }): Promise<PushResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  await prisma.pushSubscription.deleteMany({
    where: { endpoint: input.endpoint, teacherId: session.user.id },
  });
  return { ok: true };
}

export async function sendTestNotificationAction(): Promise<PushResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const subs = await prisma.pushSubscription.findMany({
    where: { teacherId: session.user.id },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });
  if (subs.length === 0) return { ok: false, error: "Perangkat ini belum terdaftar." };

  const result = await sendPush(subs, {
    title: "Tes notifikasi",
    body: "Pengingat ulang tahun sudah aktif di perangkat ini.",
    url: "/",
  });
  return result.sent > 0
    ? { ok: true }
    : { ok: false, error: "Notifikasi gagal dikirim. Coba matikan lalu aktifkan lagi." };
}