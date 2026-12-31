import type { Book } from './book';

/** Prices in cents, for the amount that the supplier sells. */
export type Prices = Record<string, number>;

/** What `amount` of an ingredient costs, in cents with their fractions. */
export const partCost = (book: Book, id: string, amount: number, prices: Prices): number =>
  (amount * prices[id]!) / book.ingredients[id]!.per;

/** Nothing is rounded here. Rounding each part first would lose a cent here and there on every plate. */
export function costOf(book: Book, amounts: Map<string, number>, prices: Prices): number {
  let cents = 0;
  for (const [id, amount] of amounts) cents += partCost(book, id, amount, prices);
  return cents;
}

/** The share of the selling price that is left after the ingredients. */
export const marginOf = (price: number, cost: number): number => 1 - cost / price;

const STEP = 50;

/** The lowest price, in steps of 50 cents, that reaches the target. The small number absorbs binary noise. */
export const priceFor = (cost: number, target: number): number =>
  Math.max(STEP, Math.ceil(cost / (1 - target) / STEP - 1e-9) * STEP);

/** How expensive one ingredient can become before the dish misses the target. Null when the dish has none of it. */
export function limitOf(book: Book, amounts: Map<string, number>, prices: Prices, id: string, price: number, target: number): number | null {
  const amount = amounts.get(id);
  if (!amount) return null;
  const others = costOf(book, amounts, prices) - partCost(book, id, amount, prices);
  return ((price * (1 - target) - others) * book.ingredients[id]!.per) / amount;
}
