import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const dish = (page: Page, name: string) => page.getByRole('listitem', { name });
const slider = (page: Page) => page.getByRole('slider');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('All 5 dishes are on target.')).toBeVisible();
});

test('butter goes up, dishes fall below target, and a new price repairs one', async ({ page }) => {
  await slider(page).fill('2075');
  await expect(page.getByRole('status')).toHaveText('2 of 5 dishes are below target.');
  await expect(dish(page, 'Mushroom tart')).toContainText('On target');

  // 30.04% of the price is above the limit of 30%, so it must not read as 30.0%.
  await expect(dish(page, 'Hazelnut cake')).toContainText('30.1%');
  await expect(dish(page, 'Hazelnut cake')).toContainText('margin 69.9%');

  const pie = dish(page, 'Chicken and leek pie');
  await expect(pie).toContainText('Below target');
  await pie.getByRole('button', { name: 'Sell for $17.50' }).click();
  await expect(pie).toContainText('On target');
  await expect(pie).toContainText('Sells for $17.50 (was $17.00)');
  await expect(page.getByRole('status')).toHaveText('Below target: Hazelnut cake.');
});

test('the limit it names is the last price that still works', async ({ page }) => {
  await expect(dish(page, 'Chicken and leek pie')).toContainText('Holds until butter costs $19.90 per kg.');
  await slider(page).fill('1990');
  await expect(dish(page, 'Chicken and leek pie')).toContainText('On target');
  await slider(page).fill('1995');
  await expect(dish(page, 'Chicken and leek pie')).toContainText('Below target');
});

test('shows what one plate needs, with the part that is trimmed off', async ({ page }) => {
  const salmon = dish(page, 'Salmon on leek cream');
  await expect(salmon).toContainText('It is in the leek cream.');
  await salmon.getByText('What one plate needs').click();
  await expect(salmon.getByRole('row', { name: 'Side of salmon' })).toHaveText(/216 g56 g\$5\.73/);
});

test('an ingredient that is not in a dish leaves it alone', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Ingredient' }).selectOption('Side of salmon');
  await expect(dish(page, 'Hazelnut cake')).toContainText('No side of salmon in it.');
  await slider(page).fill('6000');
  await expect(page.getByRole('status')).toHaveText('Below target: Salmon on leek cream.');
});

test('the address keeps the changes, and reset clears them', async ({ page }) => {
  await slider(page).fill('2075');
  await page.getByRole('combobox', { name: 'Target margin' }).selectOption('75%');
  await expect(page).toHaveURL(/#target=75&butter=2075$/);
  await page.reload();
  await expect(slider(page)).toHaveValue('2075');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('All 5 dishes are on target.')).toBeVisible();
});

test('works with the keyboard, has no accessibility errors and fits the screen', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto('/#butter=2400&salmon=6625');
  await page.reload();
  await slider(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(slider(page)).toHaveValue('2395');
  for (const summary of await page.locator('summary').all()) await summary.click();

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // The control stays on the screen while the dishes move under it.
  await page.evaluate(() => scrollTo(0, 900));
  await expect(slider(page)).toBeInViewport();
  expect(problems).toEqual([]);
});
