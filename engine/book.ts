export type Unit = 'g' | 'ml' | 'each';

export type Ingredient = {
  name: string;
  /** What the supplier charges, in cents, for `per` units. */
  cents: number;
  per: number;
  unit: Unit;
  /** The share left after peeling and trimming. 0.6 means that 40% goes in the bin. */
  usable: number;
};

export type Recipe = {
  name: string;
  /** What comes out in the end. Less than what goes in when water cooks off. */
  makes: number;
  unit: Unit;
  /** Clean amounts, as a cook weighs them. A part is an ingredient or another recipe. */
  parts: Record<string, number>;
};

export type Book = {
  ingredients: Record<string, Ingredient>;
  recipes: Record<string, Recipe>;
  /** The recipes that are on the menu, with their selling price in cents. */
  dishes: Record<string, number>;
};

/** An invented bistro. Prices and recipes are made up. */
export const BOOK: Book = {
  ingredients: {
    butter: { name: 'Butter', cents: 960, per: 1000, unit: 'g', usable: 1 },
    chicken: { name: 'Whole chicken', cents: 720, per: 1000, unit: 'g', usable: 0.62 },
    cream: { name: 'Cream', cents: 560, per: 1000, unit: 'ml', usable: 1 },
    egg: { name: 'Eggs', cents: 420, per: 12, unit: 'each', usable: 1 },
    flour: { name: 'Flour', cents: 140, per: 1000, unit: 'g', usable: 1 },
    hazelnut: { name: 'Hazelnuts', cents: 1850, per: 1000, unit: 'g', usable: 0.95 },
    leek: { name: 'Leeks', cents: 460, per: 1000, unit: 'g', usable: 0.6 },
    mushroom: { name: 'Mushrooms', cents: 1050, per: 1000, unit: 'g', usable: 0.9 },
    parmesan: { name: 'Hard cheese', cents: 2400, per: 1000, unit: 'g', usable: 0.92 },
    potato: { name: 'Potatoes', cents: 190, per: 1000, unit: 'g', usable: 0.82 },
    salmon: { name: 'Side of salmon', cents: 2650, per: 1000, unit: 'g', usable: 0.74 },
    sugar: { name: 'Sugar', cents: 150, per: 1000, unit: 'g', usable: 1 },
  },
  recipes: {
    brownButter: { name: 'Brown butter', makes: 800, unit: 'g', parts: { butter: 1000 } },
    hazelnutButter: { name: 'Hazelnut butter', makes: 390, unit: 'g', parts: { brownButter: 300, hazelnut: 100 } },
    pastry: { name: 'Pastry', makes: 840, unit: 'g', parts: { flour: 500, butter: 320, egg: 1 } },
    gnocchi: { name: 'Gnocchi dough', makes: 1250, unit: 'g', parts: { potato: 1000, flour: 250, egg: 2 } },
    leekCream: { name: 'Leek cream', makes: 900, unit: 'g', parts: { leek: 800, butter: 90, cream: 450 } },

    gnocchiPlate: { name: 'Gnocchi, hazelnut butter', makes: 1, unit: 'each', parts: { gnocchi: 260, hazelnutButter: 90, parmesan: 45 } },
    pie: { name: 'Chicken and leek pie', makes: 1, unit: 'each', parts: { pastry: 170, chicken: 150, leekCream: 160 } },
    salmonPlate: { name: 'Salmon on leek cream', makes: 1, unit: 'each', parts: { salmon: 160, leekCream: 130, potato: 200 } },
    tart: { name: 'Mushroom tart', makes: 1, unit: 'each', parts: { pastry: 130, mushroom: 130, parmesan: 25, egg: 1 } },
    cake: { name: 'Hazelnut cake', makes: 1, unit: 'each', parts: { hazelnut: 45, butter: 50, sugar: 40, flour: 30, egg: 1, cream: 60 } },
  },
  dishes: { gnocchiPlate: 1400, pie: 1700, salmonPlate: 2650, tart: 1400, cake: 900 },
};
