import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const WIDTHS = [320, 360, 375, 390, 430, 640, 768, 820, 1024, 1280, 1366, 1440, 1600, 1920];

test.describe('foundation shell', () => {
  test('homepage renders approved hero copy and CTA destinations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Turn Ad Spend Into Predictable Growth.',
    );
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: 'Get a Free Growth Audit' })).toHaveAttribute(
      'href',
      '/growth-audit',
    );
    await expect(main.getByRole('link', { name: 'See Our Approach' })).toHaveAttribute(
      'href',
      '/approach',
    );
    await expect(page).toHaveTitle(/RM Growth Partners/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://rmgrowthpartners.com/',
    );
  });

  test('has no horizontal overflow at any required width', async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test('mobile menu opens, exposes navigation, and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Open menu' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    const mobileNav = page.getByRole('navigation', { name: 'Mobile' });
    await expect(mobileNav).toBeVisible();
    await expect(mobileNav.getByRole('link', { name: 'Services' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mobileNav).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  });

  test('robots.txt disallows private routes', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toContain('Disallow: /portal');
    expect(body).toContain('Disallow: /api/');
  });

  test('homepage passes automated WCAG 2.2 AA checks', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('captures QA screenshots', async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium', 'screenshots captured once');
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.screenshot({ path: `qa/screenshots/foundation-home-${width}.png` });
    }
  });
});

test('header booking CTA is hidden below 640px and the header stays one row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(
    page.locator('header').getByRole('link', { name: 'Book a Growth Strategy Call' }).first(),
  ).toBeHidden();
  const h = await page
    .locator('header > div')
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);
  expect(h).toBeLessThanOrEqual(72);
});
