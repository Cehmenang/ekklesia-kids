export function ageFromBirthDate(birthDate: string, now = new Date()) {
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - y;
  const month = now.getMonth() + 1;
  if (month < m || (month === m && now.getDate() < d)) age -= 1;
  return age;
}

export function classForAge(age: number) {
  if (age <= 5) return "Balita";
  if (age <= 8) return "Pratama";
  if (age <= 11) return "Madya";
  return "Remaja";
}