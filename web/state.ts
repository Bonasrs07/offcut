import type { Book } from '../engine/book';
import type { Prices } from '../engine/cost';

/** What the visitor changed. It lives in the address, so a situation can be sent as a link. */
export type State = { ingredient: string; prices: Prices; menu: Record<string, number>; target: number };

export const TARGETS = [60, 65, 70, 75, 80];

export const start = (book: Book): State => ({
  ingredient: Object.keys(book.ingredients)[0]!,
  prices: Object.fromEntries(Object.entries(book.ingredients).map(([id, { cents }]) => [id, cents])),
  menu: { ...book.dishes },
  target: 70,
});

/** The slider goes from half the price to two and a half times the price. */
export const rangeOf = (cents: number): { min: number; max: number } => ({ min: cents / 2, max: cents * 2.5 });

/** Reads an address. Anything unknown or out of range is left out, because anybody can edit an address. */
export function read(hash: string, book: Book): State {
  const state = start(book);
  for (const [key, value] of new URLSearchParams(hash.replace(/^#/, ''))) {
    const number = Number(value);
    if (key === 'look' && Object.hasOwn(book.ingredients, value)) state.ingredient = value;
    else if (key === 'target' && TARGETS.includes(number)) state.target = number;
    else if (!Number.isInteger(number)) continue;
    else if (Object.hasOwn(book.ingredients, key)) {
      const { min, max } = rangeOf(book.ingredients[key]!.cents);
      if (number >= min && number <= max) state.prices[key] = number;
    } else if (Object.hasOwn(book.dishes, key) && number >= 50 && number <= 100_000) state.menu[key] = number;
  }
  return state;
}

/** Writes only what differs from the start, so an untouched page keeps a clean address. */
export function write(state: State, book: Book): string {
  const first = start(book);
  const changes = new URLSearchParams();
  if (state.ingredient !== first.ingredient) changes.set('look', state.ingredient);
  if (state.target !== first.target) changes.set('target', String(state.target));
  for (const id in state.prices) if (state.prices[id] !== first.prices[id]) changes.set(id, String(state.prices[id]));
  for (const id in state.menu) if (state.menu[id] !== first.menu[id]) changes.set(id, String(state.menu[id]));
  return changes.toString();
}
