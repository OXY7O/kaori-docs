import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {realpathSync} from 'node:fs';
import {join} from 'node:path';

export type PublishedApplicationLine = {
  line: string;
  application_release_tag: string;
  application_release_url: string;
  application_source_sha: string;
  application_image_digest: string;
  application_manifest_sha256: string;
  docs_accepted_snapshot_sha: string;
  docs_approval_url: string;
};

const shaPattern = /^[a-f0-9]{40}$/;
const digestPattern = /^sha256:[a-f0-9]{64}$/;
const approvalPattern =
  /^https:\/\/github\.com\/OXY7O\/kaori-docs\/issues\/15#issuecomment-[1-9][0-9]*$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function gate(condition: boolean, description: string): void {
  if (!condition) {
    throw new Error('Docs #15 publication gate: ' + description);
  }
}

function readJson(path: string): unknown {
  gate(existsSync(path), 'missing ' + path);
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

function containsDraft(folder: string): boolean {
  return readdirSync(folder).some((name) => {
    const file = join(folder, name);
    if (statSync(file).isDirectory()) {
      return containsDraft(file);
    }
    return (
      /\.(md|mdx)$/.test(file) && /^draft:\s*true\s*$/m.test(readFileSync(file, 'utf8'))
    );
  });
}

// Strict static checks run in the existing Docusaurus build gate.
// Actual stable app release/digest and Docs approval still need independent
// GitHub/OCI verification before any nonempty mapping is reviewed.
export function resolvePublishedApplicationDocs(
  root: string = process.cwd(),
): PublishedApplicationLine[] {
  const raw = readJson(join(root, 'docs', 'PUBLISHED_VERSIONS.json'));
  gate(isObject(raw), 'mapping must be an object');
  if (!isObject(raw)) {
    return [];
  }
  gate(raw.schema_version === 1, 'unsupported mapping schema');
  gate(
    raw.publication_state === 'awaiting-release' || raw.publication_state === 'published',
    'invalid publication state',
  );
  gate(Array.isArray(raw.published), 'published must be an array');
  if (!Array.isArray(raw.published)) {
    return [];
  }

  const versions = readJson(join(root, 'versions.json'));
  gate(
    Array.isArray(versions) &&
      versions.every((version: unknown) => typeof version === 'string'),
    'versions.json must contain native Docusaurus version names',
  );

  if (raw.published.length === 0) {
    gate(
      raw.publication_state === 'awaiting-release',
      'empty mapping cannot assert published state',
    );
    gate((versions as string[]).length === 0, 'unmapped versions are forbidden');
    const dir = join(root, 'versioned_docs');
    gate(
      !existsSync(dir) || readdirSync(dir).every((name) => name === '.gitkeep'),
      'unaccepted snapshots cannot enter versioned_docs',
    );
    return [];
  }

  gate(raw.publication_state === 'published', 'approval state missing');
  const published: PublishedApplicationLine[] = [];
  const seen = new Set<string>();
  for (const candidate of raw.published) {
    gate(isObject(candidate), 'published mapping entry must be an object');
    const entry = candidate as PublishedApplicationLine;
    const match =
      typeof entry.application_release_tag === 'string'
        ? /^v([0-9]+)\.([0-9]+)\.([0-9]+)$/.exec(entry.application_release_tag)
        : null;
    gate(match !== null, 'stable product SemVer tag required');
    gate(
      typeof entry.line === 'string' &&
        entry.line === 'v' + match?.[1] + '.' + match?.[2] &&
        !seen.has(entry.line),
      'duplicate or inconsistent Major.Minor mapping',
    );
    gate(
      entry.application_release_url ===
        'https://github.com/OXY7O/KAORI/releases/tag/' + entry.application_release_tag,
      'canonical application release URL required',
    );
    gate(
      typeof entry.application_source_sha === 'string' &&
        shaPattern.test(entry.application_source_sha) &&
        typeof entry.docs_accepted_snapshot_sha === 'string' &&
        shaPattern.test(entry.docs_accepted_snapshot_sha),
      'exact application and Docs source SHAs required',
    );
    gate(
      typeof entry.application_image_digest === 'string' &&
        digestPattern.test(entry.application_image_digest) &&
        typeof entry.application_manifest_sha256 === 'string' &&
        digestPattern.test(entry.application_manifest_sha256),
      'signed product image and manifest digest references required',
    );
    gate(
      typeof entry.docs_approval_url === 'string' &&
        approvalPattern.test(entry.docs_approval_url),
      'write-authorized issue #15 approval reference required',
    );
    const dir = join(root, 'versioned_docs', 'version-' + entry.line);
    gate(existsSync(dir) && statSync(dir).isDirectory(), 'snapshot missing');
    gate(!containsDraft(dir), 'a published snapshot contains a draft');
    gate(
      existsSync(
        join(root, 'versioned_sidebars', 'version-' + entry.line + '-sidebars.json'),
      ),
      'native versioned sidebar missing',
    );
    seen.add(entry.line);
    published.push(entry);
  }

  gate(
    JSON.stringify(versions) === JSON.stringify(published.map((entry) => entry.line)),
    'versions.json differs from the accepted ordered mapping',
  );
  const folders = readdirSync(join(root, 'versioned_docs'))
    .filter((name) => name.startsWith('version-'))
    .sort();
  gate(
    JSON.stringify(folders) ===
      JSON.stringify(published.map((entry) => 'version-' + entry.line).sort()),
    'unmapped historical version snapshots are forbidden',
  );
  return published;
}

export type CandidateArticle = {
  path: string;
  content_sha256: string;
  application_tag: string;
  application_source_sha: string;
  application_image_digest: string;
  approval_url: string;
  editorial_pr: string;
  author: string;
  reviewer: string;
  rights: 'approved-original-prose';
  scope: 'source-reviewed-editorial';
};

function candidateGate(condition: boolean, description: string): void {
  if (!condition) {
    throw new Error('Docs #142 candidate publication gate: ' + description);
  }
}

// Local schema and exact-byte verification are not independent GitHub rights
// approval. Reviewers must verify the referenced authority before admission.
// Only the initial conceptual scope is supported; operational articles require
// a separately reviewed extension of this contract.
export function resolveCandidateArticles(
  root: string = process.cwd(),
): CandidateArticle[] {
  const raw = readJson(join(root, 'docs', 'CANDIDATE_ARTICLES.json'));
  if (!isObject(raw) || raw.schema_version !== 1 || !Array.isArray(raw.articles)) {
    throw new Error('Docs #142 candidate publication gate: invalid manifest');
  }
  const result: CandidateArticle[] = [];
  const paths = new Set<string>();
  const conceptualPaths = new Set([
    'getting-started/introduction.md',
    'core-concepts/capabilities-providers-instances.md',
    'core-concepts/committed-evidence.md',
    'core-concepts/cross-domain-correlation.md',
    'core-concepts/external-source-authority.md',
    'core-concepts/governed-operational-workflows.md',
  ]);
  for (const value of raw.articles) {
    candidateGate(isObject(value), 'invalid article entry');
    const entry = value as CandidateArticle;
    candidateGate(
      [
        entry.path,
        entry.content_sha256,
        entry.application_tag,
        entry.application_source_sha,
        entry.application_image_digest,
        entry.approval_url,
        entry.editorial_pr,
        entry.author,
        entry.reviewer,
      ].every((field) => typeof field === 'string'),
      'manifest identity fields must be strings',
    );
    candidateGate(
      conceptualPaths.has(entry.path) && !paths.has(entry.path),
      'unknown, duplicate or non-editorial article path',
    );
    candidateGate(
      /^v\d+\.\d+\.\d+-rc\.[1-9]\d*$/.test(entry.application_tag) &&
        shaPattern.test(entry.application_source_sha) &&
        digestPattern.test(entry.application_image_digest) &&
        digestPattern.test(entry.content_sha256),
      'exact candidate and content identity required',
    );
    candidateGate(
      /^https:\/\/github\.com\/OXY7O\/kaori-docs\/issues\/150#issuecomment-[1-9][0-9]*$/.test(
        entry.approval_url,
      ) &&
        /^https:\/\/github\.com\/OXY7O\/kaori-docs\/pull\/[1-9][0-9]*$/.test(
          entry.editorial_pr,
        ) &&
        /^[a-zA-Z0-9-]+$/.test(entry.author) &&
        /^[a-zA-Z0-9-]+$/.test(entry.reviewer) &&
        entry.author.toLowerCase() !== entry.reviewer.toLowerCase() &&
        entry.rights === 'approved-original-prose' &&
        entry.scope === 'source-reviewed-editorial',
      'independent editorial and rights approval references required',
    );
    const file = join(root, 'content', entry.path);
    candidateGate(existsSync(file) && statSync(file).isFile(), 'article missing');
    candidateGate(
      realpathSync(file) === join(realpathSync(join(root, 'content')), entry.path),
      'article symlink forbidden',
    );
    const bytes = readFileSync(file);
    const digest = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
    candidateGate(digest === entry.content_sha256, 'article digest mismatch');
    const source = bytes.toString('utf8');
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source)?.[1] ?? '';
    const relative = entry.path.slice(0, -3);
    const id = relative.split('/').at(-1);
    const fields = frontmatter.split(/\r?\n/);
    const ids = fields.filter((line) => line.startsWith('id:'));
    const slugs = fields.filter((line) => line.startsWith('slug:'));
    candidateGate(
      (frontmatter.match(/^draft:.*$/gm) ?? []).length === 1 &&
        /^draft: false$/m.test(frontmatter) &&
        ids.length === 1 &&
        ids[0] === 'id: ' + id &&
        slugs.length === 1 &&
        slugs[0] === 'slug: /' + relative &&
        source.includes('**Unreleased / not stable:**') &&
        source.includes(entry.application_tag) &&
        source.includes(entry.application_source_sha),
      'article frontmatter, explicit route or evidence notice mismatch',
    );
    if (result.length > 0) {
      const first = result[0];
      candidateGate(
        entry.application_tag === first.application_tag &&
          entry.application_source_sha === first.application_source_sha &&
          entry.application_image_digest === first.application_image_digest,
        'mixed Application candidate identities',
      );
    }
    paths.add(entry.path);
    result.push(entry);
  }
  return result;
}
