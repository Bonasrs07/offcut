import { useEffect, useMemo, useState } from 'react';
import { rawAmounts } from '../engine/amounts';
import type { Book } from '../engine/book';
import { BOOK } from '../engine/book';
import type { Prices } from '../engine/cost';
import { costOf, marginOf } from '../engine/cost';
import { DishRow } from './DishRow';
import type { DishView } from './DishRow';
import { money, per } from './format';
import type { State } from './state';
import { TARGETS, rangeOf, read, start, write } from './state';

/** The recipes do not change, so the amounts are worked out once and never again. */
const AMOUNTS = new Map(Object.keys(BOOK.dishes).map((id) => [id, rawAmounts(BOOK, id)]));

export function App() {
  const [state, setState] = useState<State>(() => read(location.hash, BOOK));
  const change = (part: Partial<State>): void => setState((now) => ({ ...now, ...part }));

  useEffect(() => {
    // Browsers limit how often the address may change, and a slider changes it a lot.
    const timer = setTimeout(() => {
      const hash = write(state, BOOK);
      history.replaceState(null, '', hash ? `#${hash}` : location.pathname);
    }, 250);
    return () => clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const follow = (): void => setState(read(location.hash, BOOK));
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);

  const target = state.target / 100;
  const dishes = useMemo(() => viewsOf(state.prices, state.menu), [state.prices, state.menu]);
  const below = dishes.filter((dish) => marginOf(dish.price, dish.cost) < target);
  const touched = write(state, BOOK) !== '';
  // Room for the longest bar, in steps of 10%, and never so little that the bars jump on every move.
  const scale = Math.max(0.5, Math.ceil(Math.max(...dishes.map((dish) => dish.cost / dish.price)) * 10) / 10);

  return (
    <>
      <header className="top">
        <h1>Offcut</h1>
        <p>
          A demo with an invented bistro. Change what an ingredient costs, and see at once which dishes no longer earn
          enough.
        </p>
      </header>

      <main>
        <Control book={BOOK} state={state} onChange={change} status={sentence(below.map((dish) => dish.name), dishes.length)} />

        <section className="dishes">
          <div className="head">
            <h2>Share of the selling price that goes into ingredients</h2>
            <label>
              Target margin
              <select value={state.target} onChange={(event) => change({ target: Number(event.target.value) })}>
                {TARGETS.map((value) => (
                  <option key={value} value={value}>
                    {value}%
                  </option>
                ))}
              </select>
            </label>
            <button disabled={!touched} onClick={() => setState(start(BOOK))}>
              Reset
            </button>
          </div>
          <ul className="legend">
            <li className="chosen">{BOOK.ingredients[state.ingredient]!.name}</li>
            <li className="others">Everything else</li>
            <li className="target">Limit for a {state.target}% margin</li>
          </ul>
          <ul className="rows">
            {dishes.map((dish) => (
              <DishRow
                key={dish.id}
                book={BOOK}
                dish={dish}
                prices={state.prices}
                chosen={state.ingredient}
                target={target}
                scale={scale}
                onPrice={(price) => change({ menu: { ...state.menu, [dish.id]: price } })}
              />
            ))}
          </ul>
        </section>
      </main>

      <footer>
        <p>This demo runs on Cloudflare. For production apps I use Supabase and Vercel.</p>
        <p>
          Prices and recipes are made up. <a href="https://github.com/Bonasrs07/offcut">Read the code</a>
        </p>
      </footer>
    </>
  );
}

function viewsOf(prices: Prices, menu: Record<string, number>): DishView[] {
  return [...AMOUNTS].map(([id, amounts]) => ({
    id,
    name: BOOK.recipes[id]!.name,
    amounts,
    price: menu[id]!,
    cost: costOf(BOOK, amounts, prices),
  }));
}

function sentence(names: string[], all: number): string {
  if (names.length === 0) return `All ${all} dishes are on target.`;
  if (names.length === 1) return `Below target: ${names[0]}.`;
  return `${names.length} of ${all} dishes are below target.`;
}

type ControlProps = { book: Book; state: State; status: string; onChange: (part: Partial<State>) => void };

function Control({ book, state, status, onChange }: ControlProps) {
  const id = state.ingredient;
  const { name, cents, unit } = book.ingredients[id]!;
  const price = state.prices[id]!;
  const { min, max } = rangeOf(cents);
  const difference = Math.round((price / cents - 1) * 100);
  const others = Object.keys(state.prices).filter((other) => other !== id && state.prices[other] !== book.ingredients[other]!.cents);

  return (
    <section className="control" aria-label="Ingredient price">
      <label className="pick">
        <span>Ingredient</span>
        <select value={id} onChange={(event) => onChange({ ingredient: event.target.value })}>
          {Object.entries(book.ingredients).map(([key, entry]) => (
            <option key={key} value={key}>
              {entry.name}
            </option>
          ))}
        </select>
      </label>
      <label className="slide">
        <span>
          Price of {name.toLowerCase()}
          <strong>
            {money(price)} per {per(unit)}
            {difference !== 0 && <small>{difference > 0 ? `up ${difference}%` : `down ${-difference}%`}</small>}
          </strong>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={5}
          value={price}
          aria-label={`Price of ${name.toLowerCase()}`}
          aria-valuetext={`${money(price)} per ${per(unit)}`}
          onChange={(event) => onChange({ prices: { ...state.prices, [id]: Number(event.target.value) } })}
        />
      </label>
      <p role="status">{status}</p>
      {others.length > 0 && (
        <p className="also">Also changed: {others.map((other) => book.ingredients[other]!.name.toLowerCase()).join(', ')}.</p>
      )}
    </section>
  );
}
