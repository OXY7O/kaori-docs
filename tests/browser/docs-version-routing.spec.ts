import {expect, test} from '@playwright/test';
import {existsSync, readdirSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {resolveCandidateArticles} from '../../src/versioning/publication';

test('no unverified application documentation version is public', async ({page}) => {
  test.skip(
    process.env.KAORI_DOCS_EDITORIAL_PREVIEW === '1',
    'Public-version isolation is measured against production static output',
  );
  await page.goto('/');
  await expect(page.getByRole('link', {name: /KAORI v0\.3/i})).toHaveCount(0);
  await expect(page.getByRole('link', {name: /version/i})).toHaveCount(0);
  await expect(page.locator('a[href^="/v0.3/"]')).toHaveCount(0);
  const response = await page.goto('/v0.3/getting-started/introduction');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', {name: /Page Not Found/i})).toBeVisible();
});

test('opt-in native version route preview remains clearly unreleased', async ({page}) => {
  test.skip(
    process.env.KAORI_DOCS_VERSION_ROUTE_PREVIEW !== '1',
    'Native version preview requires explicit local development opt-in',
  );
  const response = await page.goto('/v0.3/getting-started/introduction');
  expect(response?.ok()).toBe(true);
  await expect(
    page.getByRole('heading', {level: 1, name: 'Introduction to KAORI'}),
  ).toBeVisible();
  await expect(
    page.getByText(/unpublished review draft|Unreleased \/ not stable/),
  ).toBeVisible();
  await expect(page.getByText(/Unreleased/i).first()).toBeVisible();
});

test('footer identifies the immutable Docs build', async ({page}) => {
  await page.goto('/');
  const version = process.env.KAORI_DOCS_BUILD_VERSION;
  const expected = version ? 'v' + version : 'development';
  const build = page.locator('[data-docs-build-version]');
  await expect(build).toBeVisible();
  await expect(build).toHaveText('Docs build ' + expected);
  await expect(build).toHaveAttribute('data-docs-build-version', expected);
  const expectedSha = process.env.KAORI_DOCS_BUILD_SHA ?? '';
  await expect(build).toHaveAttribute('data-docs-build-sha', expectedSha);
  const fits = await build.evaluate((element) => {
    const footer = element.closest('footer')!;
    return footer.scrollWidth <= footer.clientWidth + 1;
  });
  expect(fits).toBe(true);
});

test('candidate manual exposes only admitted conceptual routes', async ({
  page,
  request,
}, testInfo) => {
  test.setTimeout(90_000);
  test.skip(process.env.KAORI_DOCS_EDITORIAL_PREVIEW === '1', 'Public static build only');
  const articles = resolveCandidateArticles();
  const allowed = new Set(articles.map((entry) => '/review/' + entry.path.slice(0, -3)));
  const output = existsSync('build/review')
    ? readdirSync('build/review', {recursive: true})
        .map(String)
        .filter((name) => name.endsWith('.html'))
        .map((name) => name.replace(/\\/g, '/'))
        .map((name) => '/review/' + name.replace(/(?:\/index)?\.html$/, ''))
        .sort()
    : [];
  expect(output, 'Exact public candidate HTML corpus').toEqual([...allowed].sort());
  expect(existsSync('build/docs/CANDIDATE_ARTICLES.json')).toBe(false);
  await page.goto('/');
  if (allowed.size > 0 && (page.viewportSize()?.width ?? 0) < 997) {
    await page.getByRole('button', {name: 'Toggle navigation bar'}).click();
  }
  await expect(page.getByRole('link', {name: 'RC Manual', exact: true})).toHaveCount(
    allowed.size > 0 ? 1 : 0,
  );
  for (const route of [
    '/review/getting-started/introduction',
    '/review/core-concepts/capabilities-providers-instances',
    '/review/core-concepts/committed-evidence',
    '/review/core-concepts/cross-domain-correlation',
    '/review/core-concepts/external-source-authority',
    '/review/core-concepts/governed-operational-workflows',
    '/review/getting-started/installation-and-runtime-modes',
    '/review/product-guides/registry-overview',
    '/review/product-guides/reports-workspace-and-generation',
    '/review/docs/CONTENT_SAFETY',
    '/review/unknown',
  ]) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(allowed.has(route) ? 200 : 404);
  }
  const sitemap = await request.get('/sitemap.xml');
  expect(await sitemap.text()).not.toContain('https://docs.kaori.cloud/review/');
  for (const route of allowed) {
    await page.goto(route);
    const article = page.locator('article');
    await expect(
      article.getByText('Unreleased / not stable:', {exact: false}),
    ).toBeVisible();
    await expect(article.getByRole('heading', {level: 1})).toHaveCount(1);
    const heading = article.getByRole('heading', {level: 1});
    const fontSize = await heading.evaluate((node) =>
      parseFloat(getComputedStyle(node).fontSize),
    );
    expect(fontSize).toBeLessThanOrEqual(28);
    if ((page.viewportSize()?.width ?? 0) >= 997) {
      const sidebar = page.locator('.theme-doc-sidebar-container');
      await expect(sidebar).toBeVisible();
      await expect(sidebar.locator('a[href="' + route + '"]')).toBeVisible();
      await expect(page.locator('.table-of-contents')).toBeVisible();
    }
    const flow = article.locator('figure.kaori-visual-flow');
    await expect(flow).toHaveCount(1);
    await expect(flow).toBeVisible();
    await expect(flow.locator('figcaption')).toContainText(/Conceptual/);
    const stages = flow.locator('.kaori-visual-flow__stages > li');
    const nodes = flow.locator('.kaori-visual-flow__node');
    expect(await stages.count()).toBeGreaterThanOrEqual(3);
    expect(await nodes.count()).toBeGreaterThanOrEqual(3);
    await expect(nodes.locator('.kaori-article-icon svg')).toHaveCount(
      await nodes.count(),
    );
    await expect(flow.locator('.kaori-visual-flow__arrow')).toHaveCount(
      (await stages.count()) - 1,
    );
    const geometry = await flow.evaluate((figure) => {
      const list = figure.querySelector<HTMLElement>('.kaori-visual-flow__stages')!;
      const width = list.clientWidth;
      const horizontal = list.dataset.layout === 'linear' && width >= 560;
      const bounds = figure.getBoundingClientRect();
      const children = Array.from(
        figure.querySelectorAll('.kaori-visual-flow__node'),
        (node) => node.getBoundingClientRect(),
      );
      return {
        direction: getComputedStyle(list).flexDirection,
        expectedDirection: horizontal ? 'row' : 'column',
        overflow: figure.scrollWidth - figure.clientWidth,
        contained: children.every(
          (rect) => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
        ),
      };
    });
    expect(geometry.direction).toBe(geometry.expectedDirection);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    expect(geometry.contained).toBe(true);
    await flow.screenshot({
      path: testInfo.outputPath(route.slice(8).replaceAll('/', '-') + '-flow.png'),
    });
    await page.screenshot({
      path: testInfo.outputPath(route.slice(8).replaceAll('/', '-') + '.png'),
      fullPage: true,
    });
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    const proseLinks = article.locator(
      '.theme-doc-markdown :is(p, li, td, blockquote) a:not(.hash-link)',
    );
    expect(await proseLinks.count()).toBeGreaterThan(0);
    const decorations = await proseLinks.evaluateAll((links) =>
      links.map((link) => getComputedStyle(link).textDecorationLine),
    );
    expect(decorations.every((value) => value.includes('underline'))).toBe(true);
    const scan = await new AxeBuilder({page})
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(scan.violations, JSON.stringify(scan.violations, null, 2)).toEqual([]);
  }
});

test('local Reports draft has accessible learning figures', async ({page}, testInfo) => {
  test.skip(
    process.env.KAORI_DOCS_EDITORIAL_PREVIEW !== '1',
    'Unpublished Reports guide is local editorial preview only',
  );
  const root =
    process.env.KAORI_DOCS_VERSION_ROUTE_PREVIEW === '1'
      ? '/v0.3/'
      : '/editorial-preview/';
  const response = await page.goto(
    root + 'product-guides/reports-workspace-and-generation',
  );
  expect(response?.ok()).toBe(true);
  const article = page.locator('article');
  await expect(article.getByText('Editorial status:', {exact: false})).toBeVisible();
  const flows = article.locator('figure.kaori-visual-flow');
  await expect(flows).toHaveCount(2);
  for (const topic of ['reports-generation', 'reports-readiness']) {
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
