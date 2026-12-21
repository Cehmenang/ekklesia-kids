export type DayStatus = "present" | "absent" | "permitted" | "upcoming";

export type AttendanceEntry = {
  dateKey: string;
  status: "PRESENT" | "ABSENT" | "PERMITTED";
};

export type Streak = {
  current: number;
  best: number;
  since: string | null;
};

export type MonthView = {
  key: string;
  title: string;
  summary: string;
  daysInMonth: number;
  startWeekday: number;
  days: Record<number, DayStatus>;
  details: { day: number; label: string; status: DayStatus }[];
};

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const STATUS_MAP = {
  PRESENT: "present",
  ABSENT: "absent",
  PERMITTED: "permitted",
} as const;

function shortLabel(dateKey: string) {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

export function buildStreak(entries: AttendanceEntry[], todayKey: string): Streak {
  const counted = entries.filter((e) => e.dateKey <= todayKey && e.status !== "PERMITTED");
  const last = counted[counted.length - 1];
  if (last && last.dateKey === todayKey && last.status !== "PRESENT") counted.pop();

  let best = 0;
  let run = 0;
  for (const e of counted) {
    run = e.status === "PRESENT" ? run + 1 : 0;
    best = Math.max(best, run);
  }

  let current = 0;
  for (let i = counted.length - 1; i >= 0 && counted[i].status === "PRESENT"; i--) current++;

  const since = current > 0 ? shortLabel(counted[counted.length - current].dateKey) : null;

  return { current, best, since };
}

export function buildMonths(entries: AttendanceEntry[], todayKey: string) {
  const byDate = new Map(entries.map((e) => [e.dateKey, e.status]));
  const todayMonth = todayKey.slice(0, 7);

  const first = entries.length ? entries[0].dateKey.slice(0, 7) : todayMonth;
  const last = entries.length ? entries[entries.length - 1].dateKey.slice(0, 7) : todayMonth;
  const from = first < todayMonth ? first : todayMonth;
  const to = last > todayMonth ? last : todayMonth;

  const keys: string[] = [];
  let [y, m] = from.split("-").map(Number);
  const [endY, endM] = to.split("-").map(Number);
  while (y < endY || (y === endY && m <= endM)) {
    keys.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }

  const months: MonthView[] = keys.map((key) => {
    const [year, month] = key.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const startWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();

    const days: Record<number, DayStatus> = {};
    const details: MonthView["details"] = [];
    let sundayIndex = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      if ((startWeekday + day - 1) % 7 !== 0) continue;
      sundayIndex++;

      const dateKey = `${key}-${String(day).padStart(2, "0")}`;
      const entry = byDate.get(dateKey);
      const unresolved = dateKey > todayKey || (dateKey === todayKey && (!entry || entry === "ABSENT"));

      let status: DayStatus | null = null;
      if (unresolved) status = "upcoming";
      else if (entry) status = STATUS_MAP[entry];
      if (!status) continue;

      days[day] = status;
      details.push({ day, label: `Minggu ${sundayIndex} • ${day} ${MONTHS_SHORT[month - 1]}`, status });
    }

    const past = details.filter((d) => d.status !== "upcoming");
    const present = past.filter((d) => d.status === "present").length;
    const permitted = past.filter((d) => d.status === "permitted").length;

    let summary = "Belum ada data bulan ini";
    if (past.length > 0) {
      summary = `Hadir ${present} dari ${past.length} Minggu`;
      if (permitted > 0) summary += ` · ${permitted} izin`;
    } else if (details.length > 0) {
      summary = "Belum ada ibadah yang berlalu";
    }

    return {
      key,
      title: `${MONTHS[month - 1]} ${year}`,
      summary,
      daysInMonth,
      startWeekday,
      days,
      details,
    };
  });

  const initialMonth = Math.max(0, keys.indexOf(todayMonth));

  return { months, initialMonth };
}