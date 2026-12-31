# Offcut

**Demo with invented data:** what each dish of a bistro costs, what it should sell for, and which dishes fall below their target margin when an ingredient gets more expensive.

**[Open the live demo](https://offcut-41v.pages.dev)**

![Butter costs 116% more, and two of five dishes are below the target margin](docs/screenshot.png)

Move the slider. Each bar shows how much of the selling price goes into ingredients, with the ingredient you are changing in orange. When a bar crosses the dashed line, the dish no longer earns enough, and the page suggests a new price. The situation is kept in the address, so you can send it to somebody.

## Run it

You need [Node.js](https://nodejs.org) 22. No account and no keys.

```sh
npm run demo
```

Then open http://localhost:8787.

## How it works

```mermaid
flowchart LR
  R[Recipes, with recipes inside them] -->|once for each dish| A[Amounts to buy for one plate]
  A --> C{Multiply}
  P[Prices of ingredients] -->|on every change| C
  C --> K[Cost]
  K --> M[Margin and suggested price]
  K --> L[How far a price can rise]
```

| Part | File |
| --- | --- |
| From a dish to the amounts to buy | `engine/amounts.ts` |
| Cost, margin, suggested price, limit | `engine/cost.ts` |
| The recipe book | `engine/book.ts` |
| The situation in the address | `web/state.ts` |
| The page | `web/App.tsx`, `web/DishRow.tsx` |

**Stack:** TypeScript, React and Vite, on Cloudflare Pages. There is no server and no database: everything is calculated in the browser.

This demo runs on Cloudflare. For production apps I use Supabase and Vercel.

## Three decisions

**1. First the amounts, then the prices.** Gnocchi with hazelnut butter needs brown butter, and brown butter needs butter. Following that chain for every new price is slow and easy to get wrong. So each dish is broken down once into the amounts to buy, for example 87 g of butter for one plate. Those amounts have no price in them. When a price changes, a multiplication is enough. It also gives a second answer for free: how expensive butter can get before the dish misses its target.

**2. Two kinds of loss, in two places.** What is cut away belongs to the ingredient: 40% of a leek goes in the bin, whatever the dish. What cooks off belongs to the recipe: 1,000 g of butter make 800 g of brown butter. With one single "waste" number for both, nobody could say which one is wrong.

**3. Round once, at the end.** Prices are whole cents, but a gram of flour costs 0.14 cents. Rounding each part first would add an error for each line of a recipe. The suggested price is rounded up to the next 50 cents, never down, so it always reaches the target.

## Tests

```sh
npm test               # the calculation and the address
npm run test:browser   # needs: npx playwright install chromium
```

- **Calculation** (`tests/unit/engine.test.ts`): small recipes that can be checked by hand, a recipe that needs itself (it names the circle), and more than 2,000 costs for which the suggested price must reach the target without being a step too high.
- **Address** (`tests/unit/state.test.ts`): a situation comes back exactly as it was, and edited addresses are ignored.
- **Browser** (`tests/browser/`): the limit that the page names is the last price that works, keyboard and accessibility, on a computer and a phone screen.

## Put it on Cloudflare

```sh
npx wrangler login
npx wrangler pages project create offcut --production-branch main
npm run deploy
```

## Left out

- **Editing recipes.** The book is a file. A real one is a database with a screen for the kitchen.
- **Price history.** A real one saves each purchase with its date, so that an old report keeps the old cost.
- **Sales tax, wages and rent.** The margin here is only the selling price minus the ingredients.

Built by me with AI coding agents.
