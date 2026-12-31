import type { Book } from './book';

/**
 * How much of each ingredient has to be bought to serve one plate.
 *
 * Follows recipes inside recipes down to the ingredients, and adds back what is cut away and what
 * cooks off. The result has no prices in it, so it is worked out once for each dish. When a price
 * changes, a multiplication is enough.
 */
export function rawAmounts(book: Book, dish: string): Map<string, number> {
  const amounts = new Map<string, number>();

  const add = (id: string, needed: number, path: string[]): void => {
    const recipe = book.recipes[id];
    if (recipe) {
      const here = [...path, recipe.name];
      if (path.includes(recipe.name)) throw new Error(`A recipe needs itself: ${here.join(' > ')}`);
      for (const [part, amount] of Object.entries(recipe.parts)) add(part, (amount * needed) / recipe.makes, here);
      return;
    }
    const ingredient = book.ingredients[id];
    if (!ingredient) throw new Error(`${path.at(-1) ?? 'The menu'} needs "${id}", which is not in the book`);
    amounts.set(id, (amounts.get(id) ?? 0) + needed / ingredient.usable);
  };

  add(dish, 1, []);
  return amounts;
}

/** The names between a dish and an ingredient, for each way that leads there. */
export function pathsTo(book: Book, dish: string, ingredient: string): string[][] {
  const recipe = book.recipes[dish];
  if (!recipe) return [];
  return Object.keys(recipe.parts).flatMap((part) =>
    part === ingredient ? [[]] : pathsTo(book, part, ingredient).map((rest) => [book.recipes[part]!.name, ...rest]),
  );
}
