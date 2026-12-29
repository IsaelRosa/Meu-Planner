export const PLANS = {
  monthly: {
    key: "monthly",
    label: "Mensal",
    amount: 1000,
    intervalCount: 1,
    description: "Renovação mensal",
  },
  semester: {
    key: "semester",
    label: "Semestral",
    amount: 5000,
    intervalCount: 6,
    description: "Renovação a cada 6 meses",
  },
  annual: {
    key: "annual",
    label: "Anual",
    amount: 9000,
    intervalCount: 12,
    description: "Renovação anual",
  },
} as const;

export type PlanKey = keyof typeof PLANS;

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === "string" && value in PLANS;
}
