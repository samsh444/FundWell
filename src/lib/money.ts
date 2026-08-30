const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** Formats a Decimal-ish value (Prisma Decimal, string, or number) as USD. */
export function formatCurrency(value: unknown): string {
  return formatter.format(Number(value));
}
