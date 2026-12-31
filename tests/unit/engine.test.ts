import { describe, expect, it } from 'vitest';
import type { Book } from '../../engine/book';
import { BOOK } from '../../engine/book';
import { rawAmounts } from '../../engine/amounts';
import { costOf, limitOf, marginOf, priceFor } from '../../engine/cost';

/** Easy numbers, to check by hand. */
const small: Book = {
  ingredients: {
    butter: { name: 'Butter', cents: 1000, per: 1000, unit: 'g', usable: 1 },
    leek: { name: 'Leek', cents: 400, per: 1000, unit: 'g', usable: 0.5 },
    egg: { name: 'Egg', cents: 360, per: 12, unit: 'each', usable: 1 },
  },
  recipes: {
    brown: { name: 'Brown butter', makes: 800, unit: 'g', parts: { butter: 1000 } },
    sauce: { name: 'Sauce', makes: 500, unit: 'g', parts: { brown: 400, leek: 200 } },
    plate: { name: 'Plate', makes: 1, unit: 'each', parts: { sauce: 100, butter: 10, egg: 2 } },
  },
  dishes: { plate: 1200 },
};
const pricesOf = (book: Book): Record<string, number> =>
  Object.fromEntries(Object.entries(book.ingredients).map(([id, { cents }]) => [id, cents]));

describe('the amounts to buy for one plate', () => {
  it('counts what is cut away: half of the leek is waste', () => {
    // 100 g of 500 g of sauce need a fifth of 200 g of clean leek: 40 g clean, 80 g bought.
    expect(rawAmounts(small, 'plate').get('leek')).toBeCloseTo(80);
  });

  it('counts what cooks away, through a recipe inside a recipe', () => {
    // 80 g of brown butter come from 100 g of butter, and 10 g more go on the plate.
    expect(rawAmounts(small, 'plate').get('butter')).toBeCloseTo(110);
  });

  it('names the circle when a recipe needs itself', () => {
    const circle: Book = { ...small, recipes: { ...small.recipes, brown: { ...small.recipes['brown']!, parts: { sauce: 1 } } } };
    expect(() => rawAmounts(circle, 'plate')).toThrow('Plate > Sauce > Brown butter > Sauce');
  });

  it('says which part is missing', () => {
    const wrong: Book = { ...small, recipes: { ...small.recipes, brown: { ...small.recipes['brown']!, parts: { ghee: 1 } } } };
    expect(() => rawAmounts(wrong, 'plate')).toThrow('Brown butter needs "ghee", which is not in the book');
  });
});

describe('cost, margin and price', () => {
  const amounts = rawAmounts(small, 'plate');

  it('adds the parts up: 110 g butter, 80 g leek and 2 eggs', () => {
    expect(costOf(small, amounts, pricesOf(small))).toBeCloseTo(110 + 32 + 60);
  });

  it('does not round on the way: a thousand tiny parts keep their value', () => {
    const parts = Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [`spice${i}`, 1]));
    const book: Book = {
      ingredients: Object.fromEntries(Object.keys(parts).map((id) => [id, { name: id, cents: 400, per: 1000, unit: 'g', usable: 1 }])),
      recipes: { mix: { name: 'Mix', makes: 1, unit: 'each', parts } },
      dishes: { mix: 100 },
    };
    expect(costOf(book, rawAmounts(book, 'mix'), pricesOf(book))).toBeCloseTo(400);
  });

  it('works out the margin from the selling price', () => {
    expect(marginOf(1000, 300)).toBeCloseTo(0.7);
    expect(marginOf(200, 300)).toBeCloseTo(-0.5);
  });

  it('suggests a round price that never misses the target, and is not a step too high', () => {
    expect(priceFor(300, 0.7)).toBe(1000);
    expect(priceFor(301, 0.7)).toBe(1050);
    for (let cost = 1; cost < 3000; cost += 7) {
      for (const target of [0.5, 0.65, 0.7, 0.75, 0.85]) {
        const price = priceFor(cost, target);
        expect(price % 50).toBe(0);
        expect(marginOf(price, cost)).toBeGreaterThanOrEqual(target - 1e-9);
        if (price > 50) expect(marginOf(price - 50, cost)).toBeLessThan(target);
      }
    }
  });
});

describe('how far one price can rise', () => {
  const amounts = rawAmounts(small, 'plate');
  const prices = pricesOf(small);

  it('finds the price at which the dish is exactly on target', () => {
    const limit = limitOf(small, amounts, prices, 'butter', 1200, 0.7)!;
    expect(marginOf(1200, costOf(small, amounts, { ...prices, butter: limit }))).toBeCloseTo(0.7);
    expect(marginOf(1200, costOf(small, amounts, { ...prices, butter: limit + 1 }))).toBeLessThan(0.7);
  });

  it('has no limit for an ingredient that is not in the dish', () => {
    const without = new Map([...amounts].filter(([id]) => id !== 'leek'));
    expect(limitOf(small, without, prices, 'leek', 1200, 0.7)).toBeNull();
  });
});

describe('the recipe book of the demo', () => {
  it('can be worked out completely, and starts with every dish on target', () => {
    for (const [id, price] of Object.entries(BOOK.dishes)) {
      const amounts = rawAmounts(BOOK, id);
      expect(amounts.size).toBeGreaterThan(3);
      const margin = marginOf(price, costOf(BOOK, amounts, pricesOf(BOOK)));
      expect(margin, id).toBeGreaterThan(0.7);
      expect(margin, id).toBeLessThan(0.8);
    }
  });

  it('uses every ingredient', () => {
    const used = new Set(Object.keys(BOOK.dishes).flatMap((id) => [...rawAmounts(BOOK, id).keys()]));
    expect([...used].sort()).toEqual(Object.keys(BOOK.ingredients).sort());
  });
});
