# Review drafts for KAORI public product documentation

The source-reviewed staging capability coverage matrix and unresolved acceptance gaps are tracked in [STAGING_CONTENT_COVERAGE.md](STAGING_CONTENT_COVERAGE.md) under Docs #36; this register does not confer product release applicability.

This internal editorial register is **not** part of the Docusaurus public output. The publication boundary is governed by [CONTENT_SAFETY.md](CONTENT_SAFETY.md), the native version-routing authority [Docs #15](https://github.com/OXY7O/kaori-docs/issues/15), and the application release authority.

## Getting Started — Introduction (issue #2)

- **Draft path:** `content/getting-started/introduction.md`.
- **Editorial owner:** KAORI Docs #2; Home #1 has operator visual acceptance as of 2026-11-03 but retains its separate release/UAT governance until evidence is complete.
- **Product authority:** [KAORI Platform Direction](https://github.com/OXY7O/KAORI/blob/main/docs/product/README.md) and approved Docs #2.
- **Audience:** infrastructure operators, platform/reliability engineers, and operational governance readers.
- **Stable release applicability:** **not assigned**. Source-reviewed conceptual candidate: App RC.16, runtime UAT pending. First intended line is KAORI App `v0.3` with native route `/v0.3/`, but `v0.3.0` remains a _target_, not proof of a stable accepted application release. Docs RC versions do not qualify application content.
- **Article structure:** introduction → audience → capability/provider/instance → conceptual source-to-evidence flow → committed evidence → visibility versus authorization → links to actually published pages.
- **Native article presentation:** Docusaurus own sidebar, breadcrumb, on-page TOC, accessible anchors, and previous/next navigation. The native frontmatter carries a title, sidebar label, ordering, description, explicit slug, and `draft: true` until individual admission; it does not create a custom router or a visible stable version assertion.
- **Conceptual diagram:** accessible text-first flow or reviewed labeled illustration; no real infrastructure state or claim of enabled providers.
- **Developer preview:** explicitly run `KAORI_DOCS_EDITORIAL_PREVIEW=1 npm run dev` and inspect `/editorial-preview/getting-started/introduction`; normal builds enable native articles only through separately admitted publication mapping. The slug `/getting-started/introduction` is shared across local preview, the admitted candidate `/review/` channel and a future accepted native `/vX.Y/` line; no stable version route exists yet.
- **Article QA:** `KAORI_DOCS_EDITORIAL_PREVIEW=1 npm run test:browser` exercises the native sidebar/TOC, headings, keyboard, accessibility, responsive themes and screenshot. The production static candidate browser matrix is separately exercised by Full Admission; actual human visual/content acceptance remains required.

## Article visual presentation — candidate standard

The maintainer accepted the corrective RC.21 visual baseline (#125/#190) and
requested visual-first learning aids for the six native candidate articles
(#194/#195). RC.23 is the deployed implementation, with Full Admission
[46364275108](https://github.com/OXY7O/kaori-docs/actions/runs/46364275108)
PASS (180 browser tests passed, 24 skipped). Human visual/content acceptance
of RC.23 remains pending; this is an implementation baseline, not final UAT. Reuse this
pattern for native documentation under #2, not a second application dashboard
or a custom article router.

- Keep one clear H1, a short purpose paragraph, an explicit applicability
  notice, a logical H2/H3 hierarchy, and native sidebar, breadcrumbs, TOC and
  previous/next navigation. Do not replace prose with cards indiscriminately.
- Reuse the existing Violet/Inter/Infima tokens, `DocsIcon` and
  `ArticleVisuals.tsx` callout and concept card components where they improve
  understanding. Use native Markdown tables, lists, code blocks and admonitions
  for their semantic purpose. Avoid decorative icons on every paragraph.
- Prefer a meaningful visual when explaining a relationship, sequence, hierarchy,
  responsibility boundary, evidence lifecycle or decision. Reuse
  `ConceptualFlow` in `ArticleVisuals.tsx` for supported conceptual topics;
  use tables for comparisons, code blocks for executable examples, and
  screenshots for actual UI tasks only after applicable runtime qualification,
  rights review and sanitization. Do not turn paragraphs into decorative images.
- Keep flow nodes concise, icon plus readable HTML label and detail, semantic
  ordered stages, decorative arrows hidden from assistive technology, and an
  explicit conceptual caption. Show parallel source groups where relevant.
  Never depict a hypothetical relationship as a verified dependency or a
  conceptual sequence as a mandatory execution pipeline.
- Reuse the accepted RC.21 reading scale (15px body, H1 up to 28px, H2 22px,
  H3 18px), Violet tokens and aligned card/table/figure edges. RC.23 adapts
  linear flows at a 560px figure content width and parallel source groups at
  420px; preserve a readable vertical sequence at smaller widths rather than
  shrinking a raster diagram. Maintain non-color cues on prose links.
- For an article change, preserve approved prose and exact source provenance,
  rebind changed bytes in the admission manifest only with scoped approval,
  and request independent review of new labels, figures and assets. Use
  actual approved screenshots or original conceptual visuals; never use
  invented UI screenshots as runtime evidence.
- Use comfortable paragraph lengths and spacing, consistent heading levels,
  and responsive grids that collapse naturally on narrow screens. Preserve
  keyboard focus, contrast, reduced motion and legibility at 200% zoom.
- Extend existing Browser Quality Evidence for actual article pages in the six
  viewport / two theme matrix, including axe, overflow, navigation and
  screenshots. For conceptual flows, assert captions, icon/connector counts,
  layout direction, containment and figure screenshots in the existing native
  routing test. Do not declare visual acceptance from static build success.

## Proposed version placement — pending maintainer review and issue #15

Keep **product applicability** and **Docs artifact version** distinct:

1. **Article/sidebar version selector:** use Docusaurus native version navigation near the top of the article sidebar, listing only verified published KAORI Application Major.Minor lines; hide it when there is no accepted line to select.
2. **Article applicability:** directly beneath the article heading, show the matching app release line (for example, `Applies to KAORI v0.3.x`) only when the Docs #15 mapping has verified the accepted App stable release and Docs revision. Do not hardcode a future release line into draft markup or show a false stable badge.
3. **Documentation artifact identity:** an independently verifiable Docs release/build identity may be shown in the global footer or release details, clearly labeled **Docs release** (not KAORI application version), after its signed/accepted release identity is verified.
4. **Routes:** Documentation Home `/`; native Docusaurus guide line `/vX.Y/`; exact patch release notes `/releases/vX.Y.Z/` owned by #9. Stable canonical links and version-scoped search #16 remain separately gated.

The released application manifest/tag, accepted app SHA and immutable evidence, Docs revision/publication approval, and signed Docs artifact must all agree before presenting a published version. The KAORI App source `VERSION`, a Docs RC tag, or the Docusaurus package version alone cannot prove this.

## Candidate editorial channel — #131 / #150 / #142

The separately reviewed #131 contract permits an explicitly approved
source-reviewed conceptual scope before Application stable. See
[RC Full Content Preview Contract](RC_FULL_CONTENT_PREVIEW_CONTRACT.md) and
[RC Article Admission Register](RC_ARTICLE_ADMISSION_REGISTER.md).
Introduction and five Core Concepts have been source-reviewed against App
RC.16 (`b192af4`) with App runtime UAT pending; their draft sources were
merged via #185/#186, then explicitly admitted by #150, with native routing
#142 and first delivery RC.22. Visual-only revision #194/#195 was separately
approved in #150 and deployed as RC.23. This scope is limited to six articles;
no blanket approval of the remaining drafts follows.

The native `/review/` route exposes only independently approved exact article
identities. Candidate article scope and the Docs artifact RC
remain separate; runtime-qualified task guides and stable `/v0.3/` remain
independently gated. Keep drafts excluded and use the existing #177 signed
staging delivery after admission, followed by actual human browser review.

## Publication and validation gates

- **Versioning contract (#15):** See [Version Routing](VERSION_ROUTING.md). The empty stable publication map keeps unaccepted snapshots out of stable output; #131/#150/#142 govern candidate-only inclusion separately; the local-only `/v0.3/` routing experiment is not an accepted application release or publishable guide.
- **Current status:** RC.23 exposes the six admitted source-reviewed conceptual articles at `/review/` using `docs/CANDIDATE_ARTICLES.json`; other articles remain `draft: true` and excluded from public output. Stable mapping, product version selector and search remain withheld. The local `editorial-preview` remains an explicit development opt-in.
- **Verification:** perform locked-dependency formatting, TypeScript/build, public-scope assertions and relevant Developer Check on the **new exact head**. Previous successful checks on earlier commits are historical evidence only.
- **Activation blockers:** for stable, accept #15 and actual stable Application evidence; for candidate-only editorial scope, require #131/#150 approval and #142 admission. Remove the draft boundary only in a separately reviewed publication change; verify route, six viewports, two themes, keyboard/200% zoom, TOC/sidebar/a11y, index isolation, Full Admission, UAT, and Human Acceptance.
- **Operations:** Do not merge directly to `main`, deploy, revise DNS/edge, or claim stable Docs publication based on source review alone.
