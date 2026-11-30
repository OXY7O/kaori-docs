import {expect, test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('documentation home is accurate and accessible at six viewports and two themes', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  // Docusaurus hydrates its native color-mode state after rendering the static shell.
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true');
  await expect(page).toHaveTitle(/KAORI Documentation/);
  await expect(
    page.getByRole('heading', {level: 1, name: 'KAORI Documentation'}),
  ).toHaveCount(1);
  await expect(
    page.getByText('Versioned guides, release notes, and search appear after review.'),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {level: 2, name: 'Getting Started'}),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {level: 2, name: 'Explore Capabilities'}),
  ).toBeVisible();
  await expect(page.locator('.kaori-docs-home__category')).toHaveCount(8);
  await expect(page.locator('.kaori-docs-home__step')).toHaveCount(3);
  await expect(page.locator('.kaori-docs-home__category-status')).toHaveCount(8);
  // Exact public copy must fit each catalog card on a single line without
  // hiding text or relying on desktop-only screenshots.
  const descriptions = page.locator('.kaori-docs-home__category p');
  const lineCounts = await descriptions.evaluateAll((nodes) =>
    nodes.map((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects().length;
    }),
  );
  expect(lineCounts).toEqual(Array(8).fill(1));
  await expect(
    page.getByRole('heading', {level: 2, name: 'Documentation status'}),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {level: 2, name: 'Connected operational context'}),
  ).toBeVisible();
  await expect(page.locator('.kaori-docs-home__context h2 .hash-link')).toBeHidden();
  await expect(page.locator('a[href="#getting-started"]')).toBeVisible();
  await expect(page.locator('a[href="#explore-capabilities"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', /^(light|dark)$/);

  const navigationToggle = page.getByRole('button', {name: 'Toggle navigation bar'});
  const compactNavigation = await navigationToggle.isVisible();
  if (compactNavigation) {
    await navigationToggle.click();
  }

  // Use the actual Docusaurus system -> light -> dark -> system color-mode cycle.
  const html = page.locator('html');
  const initialSystemTheme = await html.getAttribute('data-theme');
  await expect(html).toHaveAttribute('data-theme-choice', 'system');
  const toggle = page.getByRole('button', {
    name: /Switch between dark and light mode/,
  });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme-choice', 'light');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme-choice', 'dark');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme-choice', 'system');
  await expect(html).toHaveAttribute('data-theme', initialSystemTheme!);

  await expect(page.locator('a[href="https://kaori.cloud"]').first()).toHaveAttribute(
    'href',
    'https://kaori.cloud',
  );
  await expect(page.locator('a[href="https://app.kaori.cloud"]').first()).toHaveAttribute(
    'href',
    'https://app.kaori.cloud',
  );
  const footer = page.locator('footer');
  await expect(page.locator('.navbar__brand:visible').first()).toContainText(
    'KAORI Documentation',
  );
  await expect(footer.locator('.kaori-docs-footer__brand')).toContainText(
    'KAORI Documentation',
  );
  await expect(footer.getByText('Knowledge', {exact: true})).toBeVisible();
  await expect(footer.getByText('Automation', {exact: true})).toBeVisible();
  await expect(footer.getByText('Operations', {exact: true})).toBeVisible();
  await expect(footer.getByText('Resilience', {exact: true})).toBeVisible();
  await expect(footer.getByText('Intelligence', {exact: true})).toBeVisible();
  await expect(footer.getByText('OXY7 ORBITAL', {exact: true})).toBeVisible();
  await expect(footer.getByText('Explore', {exact: true})).toBeVisible();
  await expect(footer.getByText('Product', {exact: true})).toBeVisible();
  await expect(footer.getByText('Contact', {exact: true})).toBeVisible();
  await expect(footer.getByRole('link', {name: 'Contact owner'})).toHaveAttribute(
    'href',
    'mailto:lethisaputri@gmail.com',
  );
  await expect(footer.getByRole('link', {name: 'Catalog'})).toHaveAttribute(
    'href',
    '/#explore-capabilities',
  );
  if (compactNavigation) {
    await expect(
      page.getByRole('link', {name: /Open Application/}).first(),
    ).toBeVisible();
  } else {
    const external = page.locator('.navbar__items--right a[href="https://kaori.cloud"]');
    await expect(external).toBeVisible();
    expect(
      await external.evaluate((node) => getComputedStyle(node, '::after').content),
    ).not.toBe('none');
    const navApp = page.locator('.navbar__items--right .kaori-docs-nav-app');
    const appBox = await navApp.boundingBox();
    const toggleBox = await toggle.boundingBox();
    expect(
      appBox && toggleBox && toggleBox.x - (appBox.x + appBox.width),
    ).toBeGreaterThanOrEqual(10);
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'No horizontal overflow').toBeLessThanOrEqual(1);

  const scan = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(scan.violations, JSON.stringify(scan.violations, null, 2)).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('kaori-docs-home.png'),
    fullPage: true,
  });
});

test('release-neutral RC review is reachable while versioned guides remain withheld', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const preview = page.getByRole('link', {
    name: 'Read the RC conceptual walkthrough',
  });
  await expect(preview).toBeVisible();
  await preview.click();
  await expect(page).toHaveURL(/\/rc-review$/);
  await expect(page.getByRole('heading', {level: 1})).toHaveText(
    'How KAORI connects operational evidence',
  );
  await expect(
    page.getByText('Pre-release editorial preview.', {exact: false}),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      level: 2,
      name: 'Four questions for every investigation',
    }),
  ).toBeVisible();
  const cards = page.locator('.kaori-article-concepts > li');
  await expect(cards).toHaveCount(4);
  await expect(cards.locator('svg')).toHaveCount(4);
  await expect(page.locator('.kaori-article-callout')).toBeVisible();
  await expect(page.locator('.kaori-article-figure')).toBeVisible();
  await expect(page.locator('.kaori-article-figure figcaption')).toContainText(
    'not verified dependencies',
  );
  const table = page.getByRole('table');
  await expect(table).toBeVisible();
  const geometry = await page.evaluate(() => {
    const grid = document.querySelector<HTMLElement>('.kaori-article-concepts')!;
    const items = Array.from(grid.children, (item) => item.getBoundingClientRect());
    const figure = document.querySelector<HTMLElement>('.kaori-article-figure')!;
    const table = document.querySelector<HTMLElement>('table')!;
    const title = document.querySelector<HTMLElement>('main h1')!;
    const callout = document.querySelector<HTMLElement>('.kaori-article-callout')!;
    const bounds = [grid, figure, table, callout].map((node) =>
      node.getBoundingClientRect(),
    );
    return {
      display: getComputedStyle(grid).display,
      marker: getComputedStyle(grid).listStyleType,
      border: getComputedStyle(grid.children[0]).borderTopWidth,
      columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      sameRow: Math.abs(items[0].top - items[1].top) <= 1,
      rowHeightsMatch: Math.abs(items[0].height - items[1].height) <= 1,
      aligned: bounds.every(
        (rect) =>
          Math.abs(rect.left - bounds[0].left) <= 2 &&
          Math.abs(rect.right - bounds[0].right) <= 2,
      ),
      titleSize: parseFloat(getComputedStyle(title).fontSize),
      bodySize: parseFloat(getComputedStyle(callout).fontSize),
    };
  });
  const compact = (page.viewportSize()?.width ?? 0) <= 600;
  expect(geometry.display).toBe('grid');
  expect(geometry.marker).toBe('none');
  expect(geometry.border).toBe('1px');
  expect(geometry.columns).toBe(compact ? 1 : 2);
  expect(geometry.sameRow).toBe(!compact);
  if (!compact) {
    expect(geometry.rowHeightsMatch).toBe(true);
  }
  expect(geometry.aligned, 'Article visuals share both edges').toBe(true);
  expect(geometry.titleSize).toBeLessThanOrEqual(28);
  expect(geometry.bodySize).toBe(15);
  await expect(
    page.getByRole('heading', {
      level: 2,
      name: 'Example: interpreting a monitoring signal',
    }),
  ).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.getByRole('link', {name: /KAORI v0\.3/i})).toHaveCount(0);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'RC review has no horizontal overflow').toBeLessThanOrEqual(1);
  const scan = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(scan.violations, JSON.stringify(scan.violations, null, 2)).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath('kaori-docs-rc-review.png'),
    fullPage: true,
  });
  await page.getByRole('link', {name: 'Return to Documentation Home'}).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole('heading', {level: 1, name: 'KAORI Documentation'}),
  ).toBeVisible();
});

test('same-page discovery and unpublished features stay honest', async ({page}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => {
    const node = document.activeElement;
    return Boolean(node && node !== document.body && node !== document.documentElement);
  });
  expect(focused, 'Keyboard focus must be visible on an interactive control').toBe(true);

  await page.getByRole('link', {name: 'Explore Catalog', exact: true}).click();
  await expect(page).toHaveURL(/#explore-capabilities$/);
  await expect(
    page.getByRole('heading', {level: 3, name: 'Core Concepts'}),
  ).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await expect(page.getByRole('link', {name: /version/i})).toHaveCount(0);
  await expect(page.getByRole('heading', {level: 1})).toHaveCount(1);
  await expect(page.locator('.kaori-docs-home__category a')).toHaveCount(0);
});

test('navigation, content availability, and external destinations stay scoped', async ({
  page,
}) => {
  await page.goto('/');
  const footer = page.locator('footer');
  await expect(footer.getByRole('link', {name: 'Open Application'})).toHaveAttribute(
    'href',
    'https://app.kaori.cloud',
  );
  await expect(footer.getByRole('link', {name: 'KAORI Website'})).toHaveAttribute(
    'href',
    'https://kaori.cloud',
  );
  await expect(footer.getByRole('link', {name: 'How to Use'})).toHaveAttribute(
    'href',
    '/#how-to-use',
  );
  await expect(
    footer.locator('.kaori-docs-footer__link[href^="https://"] svg'),
  ).toHaveCount(2);
  await expect(
    footer.getByRole('link', {name: 'Contact owner'}).locator('svg'),
  ).toHaveCount(1);
  await expect(page.locator('.kaori-docs-home__preview > div')).toHaveCount(3);
  await expect(page.locator('.kaori-docs-home__flow > div')).toHaveCount(3);
  await expect(page.locator('.kaori-docs-home__source')).toContainText(
    'KAORI Platform Direction',
  );
  await expect(page.locator('.kaori-docs-home__source a')).toHaveCount(0);
  await expect(page.locator('a[href*="/KAORI/blob/main/docs/product/"]')).toHaveCount(0);
  await expect(footer.getByRole('link', {name: 'Product authority'})).toHaveCount(0);
  await expect(page.locator('.kaori-docs-home__category a')).toHaveCount(0);
  await expect(page.locator('a[href^="/v"]')).toHaveCount(0);
});
