import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";

function jakartaToday() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" })
    .format(new Date())
    .split("-")
    .map(Number);
  return { y, m, d };
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { y, m, d } = jakartaToday();
  const isToday = (b: Date) => b.getUTCMonth() === m - 1 && b.getUTCDate() === d;

  const [children, teachers] = await Promise.all([
    prisma.child.findMany({
      where: { isActive: true },
      select: { fullName: true, nickname: true, birthDate: true },
    }),
    prisma.teacher.findMany({
      where: { isActive: true, birthDate: { not: null } },
      select: { name: true, nickname: true, birthDate: true },
    }),
  ]);

  // Hanya nama panggilan atau nama depan, karena tampil di layar kunci
  const labels = [
    ...children
      .filter((c) => isToday(c.birthDate))
      .map((c) => `${c.nickname ?? c.fullName.split(" ")[0]} (${y - c.birthDate.getUTCFullYear()} th)`),
    ...teachers
      .filter((t) => t.birthDate && isToday(t.birthDate))
      .map((t) => `${t.nickname ?? t.name.split(" ")[0]} (guru)`),
  ];

  if (labels.length === 0) return NextResponse.json({ ok: true, birthdays: 0 });

  const subs = await prisma.pushSubscription.findMany({
    where: { teacher: { isActive: true } },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });

  const shown = labels.slice(0, 4);
  const rest = labels.length - shown.length;

  const result = await sendPush(subs, {
    title: labels.length === 1 ? "Ulang tahun hari ini" : `${labels.length} ulang tahun hari ini`,
    body: shown.join(", ") + (rest > 0 ? ` dan ${rest} lainnya` : ""),
    url: "/",
    tag: `birthday-${y}-${m}-${d}`,
  });

  return NextResponse.json({ ok: true, birthdays: labels.length, ...result });
}