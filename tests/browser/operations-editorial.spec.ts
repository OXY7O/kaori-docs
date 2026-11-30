import {expect, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Operations Center draft remains outside public candidate scope', async ({
  request,
}) => {
  test.skip(
    process.env.KAORI_DOCS_EDITORIAL_PREVIEW === '1',
    'Public static output only',
  );
  const response = await request.get(
    '/review/product-guides/operations-center-jobs-and-lifecycle',
  );
  expect(response.status()).toBe(404);
});

test('local Operations Center draft has accessible learning figures', async ({
  page,
}, testInfo) => {
  test.skip(
    process.env.KAORI_DOCS_EDITORIAL_PREVIEW !== '1',
    'Unpublished Operations Center guide is local editorial preview only',
  );
  const root =
    process.env.KAORI_DOCS_VERSION_ROUTE_PREVIEW === '1'
      ? '/v0.3/'
      : '/editorial-preview/';
  const response = await page.goto(
    root + 'product-guides/operations-center-jobs-and-lifecycle',
  );
  expect(response?.ok()).toBe(true);
  const article = page.locator('article');
  await expect(article.getByText('Editorial status:', {exact: false})).toBeVisible();
  await expect(article.locator('figure.kaori-visual-flow')).toHaveCount(4);
  for (const topic of [
    'operations-jobs',
    'operations-archive',
    'operations-secret-protection',
    'operations-infrastructure-automation',
  ]) {
    const flow = article.locator('figure[data-topic="' + topic + '"]');
    await expect(flow).toBeVisible();
    await expect(flow.locator('figcaption')).toContainText(/Conceptual/);
    expect(
      await flow.evaluate((node) => node.scrollWidth - node.clientWidth),
    ).toBeLessThanOrEqual(1);
    await flow.screenshot({path: testInfo.outputPath(topic + '.png')});
  }
  const scan = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(scan.violations, JSON.stringify(scan.violations, null, 2)).toEqual([]);
});
