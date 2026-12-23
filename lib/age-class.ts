export const CLASSES = ["Kecil", "Sedang", "Besar"] as const;
export type ClassName = (typeof CLASSES)[number];

export function ageFromBirthDate(birthDate: string, now = new Date()) {
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - y;
  const month = now.getMonth() + 1;
  if (month < m || (month === m && now.getDate() < d)) age -= 1;
  return age;
}

export function classForAge(age: number): ClassName {
  if (age <= 6) return "Kecil";
  if (age <= 9) return "Sedang";
  return "Besar";
}