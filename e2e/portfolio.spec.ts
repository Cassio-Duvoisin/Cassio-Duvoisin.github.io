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
  await expect(
    page.getByRole('heading', { level: 1, name: 'Cassio Vitor Duvoisin' }),
  ).toBeVisible();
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

test('résumé renders a real PDF and the version switch changes the download', async ({ page }) => {
  await page.goto('/curriculo');
  // A rendered page canvas proves pdf.js actually loaded the document, rather than the
  // "unavailable" fallback that shipped while public/curriculo/ was empty.
  await expect(page.locator('.react-pdf__Page canvas').first()).toBeVisible({ timeout: 20_000 });

  const download = page.getByRole('link', { name: /baixar pdf|download pdf/i });
  await expect(download).toHaveAttribute('href', /curriculo-pt\.pdf$/);

  await page.getByRole('button', { name: /^Inglês$|^English$/ }).click();
  await expect(download).toHaveAttribute('href', /curriculo-en\.pdf$/);
  await expect(page.locator('.react-pdf__Page canvas').first()).toBeVisible({ timeout: 20_000 });
});

test('certificate cards show a real page preview, not the generic icon', async ({ page }) => {
  await page.goto('/certificados');
  const thumb = page.locator('img[src*="certificates/thumbs/"]').first();
  await expect(thumb).toBeVisible();
  // naturalWidth > 0 means the browser decoded the file, not that the tag merely exists.
  // Polled because the images are lazily loaded: being visible does not mean decoded yet.
  await expect
    .poll(() => thumb.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(thumb).toHaveAttribute('alt', /\S/);
});

test('academic works open in the embedded PDF reader', async ({ page }) => {
  await page.goto('/projetos');
  const read = page.getByRole('button', { name: /ler o pdf|read the pdf/i });
  if ((await read.count()) === 0) {
    test.skip(true, 'no works registered in content/works.json yet');
  }
  await expect(page.getByRole('heading', { name: /trabalhos|academic work/i })).toBeVisible();
  await read.first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('project gallery opens, navigates and closes with Escape', async ({ page }) => {
  await page.goto('/projetos');
  const cover = page.getByRole('button', { name: /ver imagens|view images/i });
  if ((await cover.count()) === 0) {
    test.skip(true, 'no project media registered in content/projects.json yet');
  }
  await cover.first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('publications are grouped by genre and the patent shows its own fields', async ({ page }) => {
  await page.goto('/publicacoes');
  await expect(page.getByRole('heading', { name: 'Artigos' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Patentes' })).toBeVisible();
  // A patent has no readable PDF: it is presented by metadata alone.
  await expect(page.getByText(/INPI/)).toBeVisible();
  await expect(page.getByText(/Depositada em/)).toBeVisible();
});

test('accessibility: no serious violations on the main pages', async ({ page }) => {
  for (const path of ['/', '/curriculo', '/projetos', '/publicacoes', '/certificados']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoSeriousA11y(page);
  }
});

test('accessibility: overlays are clean too, not just the initial page load', async ({ page }) => {
  // The certificate viewer is the one overlay that always has content to open.
  await page.goto('/certificados');
  await page
    .getByRole('button', { name: /ver certificado|view certificate/i })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoSeriousA11y(page);

  await page.goto('/projetos');
  const cover = page.getByRole('button', { name: /ver imagens|view images/i });
  if ((await cover.count()) > 0) {
    await cover.first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectNoSeriousA11y(page);
  }
});
