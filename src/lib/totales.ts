export function totalConDescuento(subtotal: number, ivaPct: number, descuentoPct: number): number {
  const baseConDescuento = subtotal * (1 - descuentoPct / 100);
  return baseConDescuento + baseConDescuento * (ivaPct / 100);
}
