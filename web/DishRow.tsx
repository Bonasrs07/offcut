import type { CSSProperties } from 'react';
import { pathsTo } from '../engine/amounts';
import type { Book } from '../engine/book';
import type { Prices } from '../engine/cost';
import { limitOf, marginOf, partCost, priceFor } from '../engine/cost';
import { amountOf, money, per, percent, percentUp } from './format';

export type DishView = { id: string; name: string; amounts: Map<string, number>; price: number; cost: number };

type Props = {
  book: Book;
  dish: DishView;
  prices: Prices;
  chosen: string;
  target: number;
  scale: number;
  onPrice: (price: number) => void;
};

export function DishRow({ book, dish, prices, chosen, target, scale, onPrice }: Props) {
  const { id, name, amounts, price, cost } = dish;
  const margin = marginOf(price, cost);
  const below = margin < target;
  const fromChosen = partCost(book, chosen, amounts.get(chosen) ?? 0, prices);
  const suggested = priceFor(cost, target);
  const width = (share: number): string => `${(share / scale) * 100}%`;

  return (
    <li className={below ? 'dish below' : 'dish'} aria-labelledby={id}>
      <h3 id={id}>{name}</h3>
      <p className="price">
        Sells for <strong>{money(price)}</strong>
        {price !== book.dishes[id] && <> (was {money(book.dishes[id]!)})</>}
      </p>

      <div className="chart" aria-hidden="true">
        <div className="plot" style={{ '--limit': width(1 - target) } as CSSProperties}>
          {fromChosen > 0 && <span className="bar chosen" style={{ width: width(fromChosen / price) }} />}
          <span className="bar others" style={{ width: width((cost - fromChosen) / price) }} />
        </div>
        <span className="value">{percentUp(cost / price)}</span>
      </div>

      <p className="verdict">
        {below && <WarningIcon />}
        <span>
          <strong>
            {below ? 'Below target' : 'On target'}, margin {percent(margin)}.
          </strong>{' '}
          {below ? `Ingredients cost ${money(cost)}.` : outlook(book, dish, prices, chosen, target)}
        </span>
      </p>
      {below && (
        <button className="fix" onClick={() => onPrice(suggested)}>
          Sell for {money(suggested)}
        </button>
      )}
      <Parts book={book} dish={dish} prices={prices} chosen={chosen} />
    </li>
  );
}

function outlook(book: Book, { id, amounts, price }: DishView, prices: Prices, chosen: string, target: number): string {
  const { name, unit } = book.ingredients[chosen]!;
  const limit = limitOf(book, amounts, prices, chosen, price, target);
  if (limit === null) return `No ${name.toLowerCase()} in it.`;
  const through = pathsTo(book, id, chosen).find((path) => path.length > 0);
  // Rounded down, so the price named here is still fine.
  const holds = `Holds until ${name.toLowerCase()} costs ${money(Math.floor(limit))} per ${per(unit)}.`;
  return through ? `${holds} It is in the ${through[0]!.toLowerCase()}.` : holds;
}

function Parts({ book, dish, prices, chosen }: { book: Book; dish: DishView; prices: Prices; chosen: string }) {
  const parts = [...dish.amounts]
    .map(([id, amount]) => ({ id, amount, cost: partCost(book, id, amount, prices), ...book.ingredients[id]! }))
    .sort((a, b) => b.cost - a.cost);
  return (
    <details>
      <summary>What one plate needs</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Ingredient</th>
            <th scope="col">To buy</th>
            <th scope="col">Trimmed off</th>
            <th scope="col">Cost</th>
          </tr>
        </thead>
        <tbody>
          {parts.map(({ id, name, amount, unit, usable, cost }) => (
            <tr key={id} className={id === chosen ? 'chosen' : ''}>
              <th scope="row">{name}</th>
              <td>{amountOf(amount, unit)}</td>
              <td>{usable < 1 ? amountOf(amount * (1 - usable), unit) : 'None'}</td>
              <td>{money(cost)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>
              Together, rounded once
            </th>
            <td>{money(dish.cost)}</td>
          </tr>
        </tfoot>
      </table>
    </details>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.5 18.5 17h-17zM10 8v4.2M10 14.6v.1" />
    </svg>
  );
}
