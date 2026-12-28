import type { EngineeringEstimate, StructureConfig } from "../types/trussline";
import { productRegistry } from "../modules/ProductRegistry";

export function computeEstimate(config: StructureConfig): EngineeringEstimate {
  return productRegistry.get(config.structure).estimate(config);
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1000) {
    return `$${Math.round(amount / 1000)}k`;
  }
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}
