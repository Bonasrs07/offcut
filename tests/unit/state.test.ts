import { expect, it } from 'vitest';
import { BOOK } from '../../engine/book';
import { read, start, write } from '../../web/state';

it('comes back from the address exactly as it was', () => {
  const state = { ...start(BOOK), ingredient: 'salmon', target: 75 };
  state.prices = { ...state.prices, salmon: 3100, flour: 70 };
  state.menu = { ...state.menu, pie: 1850 };
  expect(read(`#${write(state, BOOK)}`, BOOK)).toEqual(state);
});

it('leaves the address empty while nothing has changed', () => {
  expect(write(start(BOOK), BOOK)).toBe('');
});

it.each(['#butter=-5', '#butter=99999', '#butter=abc', '#butter=1000.5', '#target=99', '#look=caviar', '#pie=0', '#__proto__=1', '#look=toString', '#nothing'])(
  'ignores %s',
  (hash) => expect(read(hash, BOOK)).toEqual(start(BOOK)),
);
