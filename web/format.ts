import type { Unit } from '../engine/book';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (cents: number): string => dollars.format(cents / 100);
/** Rounded down to a tenth, so a dish that just misses 70% never reads as 70%. */
export const percent = (share: number): string => `${(Math.floor(share * 1000 + 1e-6) / 10).toFixed(1)}%`;

/** Rounded up for the same reason: just above the limit has to look above it. The two always add up to 100%. */
export const percentUp = (share: number): string => `${(Math.ceil(share * 1000 - 1e-6) / 10).toFixed(1)}%`;

const PER: Record<Unit, string> = { g: 'kg', ml: 'litre', each: 'dozen' };
export const per = (unit: Unit): string => PER[unit];

export const amountOf = (amount: number, unit: Unit): string =>
  unit === 'each' ? `${Number(amount.toFixed(1))}` : `${amount < 10 ? amount.toFixed(1) : Math.round(amount)} ${unit}`;
