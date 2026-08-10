import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Collect console + page errors so tests can assert a clean load. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

async function expectNoSeriousA11y(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
}

test('home loads with identity, knowledge graph and no console errors', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Cassio Vitor Duvoisin' })).toBeVisible();
  // The circle-packing knowledge graph renders as an SVG with nested circles.
  const graph = page.locator('svg[role="img"]');
  await expect(graph).toBeVisible();
  expect(await graph.locator('circle').count()).toBeGreaterThan(5);
  // Legend (in the aside) shows the knowledge areas.
  await expect(page.locator('aside').getByText('Computação')).toBeVisible();
  expect(errors).toEqual([]);
});

test('deep-link to projects resolves (SPA base path) and shows a curated project', async ({
  page,
}) => {
  await page.goto('/projetos');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'MasterMind' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Telemetria EFICEM' })).toBeVisible();
});

test('language switch updates the UI', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Início' })).toBeVisible();
  await page.getByRole('button', { name: /idioma|language/i }).click();
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
});

test('theme toggle switches to dark', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /tema|theme/i }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('graph is interactive (clicking a circle does not crash the page)', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  const circles = page.locator('svg[role="img"] circle');
  await expect(circles.first()).toBeVisible();
  // Click a few circles (areas/subareas/leaves) — none should error.
  const count = await circles.count();
  await circles.nth(Math.min(count - 1, 5)).click({ force: true });
  await page.waitForTimeout(150);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test('résumé page renders and a certificate opens in the viewer', async ({ page }) => {
  // Currículo page (CV PDF may be absent -> graceful state, still renders heading).
  await page.goto('/curriculo');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // Certificates: opening a card shows the modal PDF viewer.
  await page.goto('/certificados');
  await expect(page.getByRole('heading', { name: /demibav/i })).toBeVisible();
  await page
    .getByRole('button', { name: /ver certificado|view certificate/i })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('publications shows a graceful empty state', async ({ page }) => {
  await page.goto('/publicacoes');
  await expect(page.getByText(/nenhuma publica/i)).toBeVisible();
});

test('accessibility: no serious violations on the main pages', async ({ page }) => {
  for (const path of ['/', '/curriculo', '/projetos', '/publicacoes', '/certificados']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoSeriousA11y(page);
  }
});
