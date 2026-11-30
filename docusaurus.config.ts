import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {
  resolveCandidateArticles,
  resolvePublishedApplicationDocs,
} from './src/versioning/publication';

// The public build must never enable unverified application-version documentation.
// Issue #2 permits native article review only in an explicitly opted-in local dev session.
// Issue #15 separately owns release-qualified version routing and publication.
const editorialPreview =
  process.env.KAORI_DOCS_EDITORIAL_PREVIEW === '1' &&
  process.env.npm_lifecycle_event === 'dev' &&
  process.env.NODE_ENV !== 'production' &&
  process.env.CI !== 'true';

// Native route smoke only in opt-in development, not in any public build.
const versionRoutePreview =
  editorialPreview && process.env.KAORI_DOCS_VERSION_ROUTE_PREVIEW === '1';
const publishedApplicationDocs = resolvePublishedApplicationDocs();
const publishedLines = publishedApplicationDocs.map((entry) => entry.line);
const candidateArticles = resolveCandidateArticles();
if (candidateArticles.length > 0 && publishedLines.length > 0) {
  throw new Error(
    'Docs #142: candidate and stable routing require lifecycle reconciliation',
  );
}
const candidateDocsOptions: Preset.Options['docs'] =
  candidateArticles.length === 0
    ? false
    : {
        path: 'content',
        routeBasePath: 'review',
        sidebarPath: './sidebars.ts',
        breadcrumbs: true,
        include: candidateArticles.map((entry) => entry.path),
      };

const publishedDocsOptions: Preset.Options['docs'] =
  publishedLines.length === 0
    ? false
    : {
        path: 'content',
        routeBasePath: '/',
        sidebarPath: './sidebars.ts',
        breadcrumbs: true,
        includeCurrentVersion: false,
        lastVersion: publishedLines[0],
        onlyIncludeVersions: publishedLines,
        versions: Object.fromEntries(
          publishedApplicationDocs.map((entry) => [
            entry.line,
            {
              label: 'KAORI ' + entry.line + '.x',
              path: entry.line,
              banner: 'none',
              badge: true,
            },
          ]),
        ),
      };

const buildVersion = process.env.KAORI_DOCS_BUILD_VERSION ?? '';
const buildSha = process.env.KAORI_DOCS_BUILD_SHA ?? '';
const validVersion = /^\d+\.\d+\.\d+-rc\.[1-9]\d*$/.test(buildVersion);
const validSha = /^[a-f0-9]{40}$/.test(buildSha);
if ((buildVersion || buildSha) && (!validVersion || !validSha)) {
  throw new Error('Docs build identity requires exact RC version and SHA');
}

const config: Config = {
  customFields: {
    candidateManualPath: candidateArticles.length
      ? '/review/' + candidateArticles[0].path.slice(0, -3)
      : '',
    candidateHasGettingStarted: candidateArticles.some((entry) =>
      entry.path.startsWith('getting-started/'),
    ),
    candidateHasCoreConcepts: candidateArticles.some((entry) =>
      entry.path.startsWith('core-concepts/'),
    ),
    docsBuildVersion: buildVersion ? 'v' + buildVersion : 'development',
    docsBuildSha: buildSha,
  },
  title: 'KAORI Documentation',
  tagline: 'Knowledge, Automation, Operations, Resilience & Intelligence',
  url: 'https://docs.kaori.cloud',
  baseUrl: '/',
  favicon: 'branding/kaori-logo.svg',
  trailingSlash: false,
  scripts: editorialPreview ? [] : [{src: '/analytics.js', defer: true}],
  clientModules: editorialPreview ? [] : [require.resolve('./src/analytics/client')],
  onBrokenLinks: 'throw',
  i18n: {defaultLocale: 'en', locales: ['en']},
  presets: [
    [
      'classic',
      {
        docs: versionRoutePreview
          ? {
              path: 'content',
              routeBasePath: '/',
              sidebarPath: './sidebars.ts',
              breadcrumbs: true,
              lastVersion: 'current',
              versions: {
                current: {
                  label: 'Unreleased version-routing preview',
                  path: 'v0.3',
                  banner: 'unreleased',
                },
              },
            }
          : editorialPreview
            ? {
                path: 'content',
                routeBasePath: 'editorial-preview',
                sidebarPath: './sidebars.ts',
                breadcrumbs: true,
              }
            : candidateDocsOptions || publishedDocsOptions,
        blog: false,
        sitemap: {ignorePatterns: ['/review/**']},
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],
  themeConfig: {
    image: 'branding/kaori-logo.svg',
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
      disableSwitch: false,
    },
    navbar: {
      title: 'KAORI Documentation',
      logo: {alt: 'KAORI logo', src: 'branding/kaori-logo.svg'},
      items: [
        {to: '/', label: 'Overview', position: 'left'},
        ...(candidateArticles.length > 0 && !editorialPreview
          ? [
              {
                to: '/review/' + candidateArticles[0].path.slice(0, -3),
                label: 'RC Manual',
                position: 'left' as const,
              },
            ]
          : []),
        ...(publishedLines.length > 0
          ? [{type: 'docsVersionDropdown' as const, position: 'left' as const}]
          : []),
        {href: '/#explore-capabilities', label: 'Catalog', position: 'left'},
        {href: '/#how-to-use', label: 'How to Use', position: 'left'},
        {href: 'https://kaori.cloud', label: 'KAORI Website', position: 'right'},
        {
          href: 'https://app.kaori.cloud',
          label: 'Open Application',
          position: 'right',
          className: 'kaori-docs-nav-app',
        },
      ],
    },
    footer: {
      style: 'light',
      logo: {
        alt: 'KAORI Documentation',
        src: 'branding/kaori-logo.svg',
        width: 32,
        height: 32,
      },
      links: [
        {
          title: 'Explore',
          items: [
            {label: 'Overview', to: '/'},
            {label: 'Catalog', href: '/#explore-capabilities'},
            {label: 'How to Use', href: '/#how-to-use'},
          ],
        },
        {
          title: 'Product',
          items: [
            {label: 'Open Application', href: 'https://app.kaori.cloud'},
            {label: 'KAORI Website', href: 'https://kaori.cloud'},
          ],
        },
        {
          title: 'Contact',
          items: [{label: 'Contact owner', href: 'mailto:lethisaputri@gmail.com'}],
        },
      ],
      copyright: '© 2026 KAORI. All rights reserved. · Release-qualified content only.',
    },
  } satisfies Preset.ThemeConfig,
};
export default config;
