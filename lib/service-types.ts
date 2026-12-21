export const SERVICE_TYPES = [
  { value: "BIASA", label: "Biasa", color: "#707881", special: false },
  { value: "PASKAH", label: "Paskah", color: "#894D00", special: true },
  { value: "NATAL", label: "Natal", color: "#BA1A1A", special: true },
  { value: "KEMERDEKAAN", label: "Kemerdekaan", color: "#006194", special: true },
  { value: "GABUNGAN", label: "Gabungan", color: "#785A00", special: true },
] as const;

export type ServiceTypeValue = (typeof SERVICE_TYPES)[number]["value"];

export const serviceTypeInfo = (value: ServiceTypeValue) =>
  SERVICE_TYPES.find((t) => t.value === value)!;