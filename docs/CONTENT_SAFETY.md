# Public documentation authoring and security

## Release and authority

Public product documentation is English, explicitly **release-qualified or candidate-review scoped**, not a mirror of all internal KAORI files. The application product README, module documentation and accepted release manifest govern claims. Authors must record applicable application release line, source issue/commit, content owner and review outcome before publishing an article. A development `VERSION` is not evidence of a released product.

## Source placement

- Internal engineering, CI, delivery, security operations, private implementation evidence and instructions stay in repository `docs/`; the Docusaurus docs plugin **must never use this path**.
- Public drafts are not served from `src/pages/`, `static/` or an enabled plugin. A `content/` article is eligible only after exact-source review and either #15 stable publication admission or #131/#150/#142 candidate-only admission.
- Do not add placeholder URLs, fictional version menus or a search bar that appears functional without a real eligible public index.
- Diagrams must be conceptual and source-attributed; screenshots must be sanitized and approved. No credentials, hostnames, personal data, provider secrets, infrastructure identifiers or private operational state.

## Editorial checks

Check capability maturity (Available/In progress/Planned/Future), provider authority, safe examples and cross-domain evidence language. Changes to application functionality, security, release mapping or architecture must update the owning canonical application docs and link issue/PR work across repositories. Docs does not add an independent release engine or replicate the live provider.

Docs Major.Minor applicability and exact patch release notes follow #15 and #9. Local-first version-isolated search is a separate #16 gate. Public DNS/TLS/routing and host deployment remain separate infrastructure approvals.

## Release-neutral drafting before the first stable Application release

While [KAORI Application](https://github.com/OXY7O/KAORI) has no accepted stable release for the documented line, maintain unpublished drafts and begin with conceptual material that is explicitly release-neutral (for example platform purpose, capability → provider → instance, provider authority, committed evidence, uncertainty, and governed decision boundaries). Reuse existing article structure such as `content/getting-started/introduction.md`; do not introduce new frontmatter conventions, routes, or a parallel documentation framework.

Before proposing an article for review:

1. **Authority:** Identify the governing KAORI product/architecture document and owning issue. If current accepted product documentation conflicts with a newer implementation, reconcile the authority in the Application first; do not silently choose whichever wording fits the article.
2. **Applicability:** State whether the text is conceptual or tied to an accepted Application release. Keep `draft: true` for pre-release editorial examples and do not claim a capability is Available merely because staging code or an RC exists.
3. **Public-source hygiene:** Treat **every tracked file in this public GitHub repository**, including `docs/`, as readable by outsiders. The fact that Docusaurus excludes `docs/` from the website build is **not** confidential storage. Never commit real secrets, sensitive network addresses, asset IDs, internal topology, customer records, operator receipts, or unapproved screenshots to any tracked path.
4. **Rights:** First-party source is governed by `LICENSE`, approved public `content/` prose by `CONTENT_LICENSE.md`, and protected branding/third-party material by `NOTICE` and their original licenses. A reusable public example must not reproduce private operational instructions or grant access to a hosted environment.
5. **Review:** Record the editorial owner, issue/source commit, any required accessibility/sanitization check, and reviewer decision against the existing issue/PR evidence. Use the existing Developer Check and Full Admission gates; do not invent a content-specific validation script.

**Stable publication HOLD:** `docs/PUBLISHED_VERSIONS.json` remains `awaiting-release` with an empty `published` array, and native Docusaurus versions remain empty. Do not enable stable routes, version selector, stable search corpus, release notes, or stable product compatibility claims until [#15](https://github.com/OXY7O/kaori-docs/issues/15) verifies the accepted stable Application and reviewed Docs snapshot. Staging editorial review and a successful build do not satisfy this gate.

**Candidate review exception:** #131 defines the bounded native `/review/` channel, separate from stable versions. No candidate article is public until #150 records exact-source editorial and rights approval, the applicable evidence state, explicit inclusion, and #142 admits the allowlist and negative-output tests. Early source-reviewed conceptual/orientation chapters must disclose pending runtime evidence; operational, permission-sensitive, setup and provider guides require accepted scoped Application runtime evidence. No unapproved draft, internal source or unsupported workflow may be served. Existing #177 standing delivery permits only the independently admitted build scope; it is not article approval.

## Release-neutral conceptual walkthrough for public RC review — #125

The existing Documentation Home may link to one explicitly reviewed, **public-safe,
version-neutral conceptual** static walkthrough at `/rc-review` for Human
Visual/Editorial UAT on the already approved public one-slot Docs RC site.
This is a carefully bounded extension of the existing Home's conceptual
orientation, **not** a new published product article source or versioned
documentation publication mechanism. It is separate from the draft
`content/getting-started/introduction.md` and may not copy an unreviewed
draft into `src/pages/`.

The walkthrough may explain only accepted platform-level **Sources → Context →
Evidence → Governance** principles, why committed evidence matters, and a
clearly fictional read-only investigation example. It must explicitly state
that no product release applicability, active provider, permission, runtime,
coverage or operational result is verified by the illustration. Use the
existing Docusaurus page layout and inherited Website/KAORI Violet styling;
it is a public page, so first-party authoring, rights and safety review apply.

**All existing publication safeguards remain:** the 15 `content/` articles
retain `draft: true`; `docs/PUBLISHED_VERSIONS.json` stays
`awaiting-release` with no published version; native `/v0.3/` product
guides, exact patch release notes and local search remain withheld until
their separate #15/#9/#16 and accepted KAORI Application stable release
evidence. The new page is for **conceptual RC feedback only**, not permission
to show full draft guides or treat the current Docs RC as stable.

Release of the updated page to `https://docs.kaori.cloud/rc-review`
requires accepted #125 source and copyright/safety review, merged-SHA Full
Admission, Browser Quality Evidence, a newly signed immutable Docs RC from
the exact admitted staging SHA, and new #14 source/tag/digest public swap
authorization. The active single Docs slot must pass strict HTTPS/edge,
rollback and human browser UAT. Normal Git pushes and this document alone
cannot authorize a host change.

## Public release process

An accepted Docs release requires source SHA, version/applicability evidence, public-content isolation, QA/browser accessibility, immutable static OCI digest and signed provenance, approved staging UAT and explicit human acceptance. A green static build alone does not permit public deployment.

## Documentation Home content record — issue #1

- **Authority:** [KAORI Platform Direction](https://github.com/OXY7O/KAORI/blob/main/docs/product/README.md), with approved Home scope in Docs #1 and Website #108.
- **Editorial owner:** Docs #1. The introduction, eight topic labels and conceptual flow are version-neutral, with no assertion that a product capability or provider is released.
- **Public readiness:** Work-branch review candidate only. Topic cards remain non-clickable; Get Started and Explore Capabilities are working same-page anchors.
- **Release applicability:** No application version is asserted. Publication of versioned guides is owned by #15 and source-released App evidence; local search by #16.
- **Acceptance evidence:** Exact-head Developer Check, merged-SHA Full Admission, six-viewport browser checks, operator UAT and Human Acceptance remain separate and must be recorded only after completion.

## Documentation Home visual parity — issue #57

- **Authority:** Docs #1 (Home foundation) and bounded #57 (editorial layout), approved KAORI Application Design System and KAORI Website `HOMEPAGE_REVIEW.md`, `global.css`, `Icon.astro` and native website/footer presentation.
- **Content:** Short, conceptual English summaries; no public product documentation release is asserted. The eight existing topic categories are intentionally informational and non-clickable until release-qualified guides, version routes and search are separately accepted under #2–#9, #15 and #16.
- **Navigation:** Native Docusaurus navbar and footer own the public header/theme/mobile and footer structure. Overview, Catalog and How to Use point to real root/section anchors; external Website and Application destinations remain accurate. Contact owner uses the already approved KAORI Website public contact address.
- **Design:** Inter and the neutral-first KAORI Website Violet token family; reusable Lucide-outline icon vocabulary shared by Docs Home topics, process steps and conceptual context diagram. Light/dark parity and screen-reader text remain mandatory; no operational health is represented by violet styling.
- **Attribution and availability:** The diagram describes authority → normalization and committed evidence → cross-domain context, never live provider data. `In preparation` is a neutral publication label, not a claim that guides are published or that a specific KAORI Application release is available.
- **Validation:** Existing six-viewport/two-theme Playwright/axe, keyboard/focus, no-overflow and CTA/anchor/footers; new exact-merge SHA Full Admission, signed candidate and live public-edge verification are independently required. Human Visual UAT, rollback drill, main and stable promotion remain separately controlled.

## Documentation Home UAT refinement — issue #57, navbar and footer

- **Observed feedback:** The deployed RC.4 navbar/footer still used the abbreviation `KAORI Docs`, native boxed external-link icons, and a cramped theme toggle. The native footer placed the logo below link columns and did not show the official KAORI acronym.
- **Authority:** Approved KAORI Website `SiteFooter.astro`, `SiteHeader.astro` and `Icon.astro`; global KAORI Violet/Inter and neutral-first light/dark design system. The official acronym is **Knowledge, Automation, Operations, Resilience & Intelligence**.
- **Scoped presentation:** The site title, brand and page identity use **KAORI Documentation**. Existing Docusaurus navbar/mobile/theme operation is retained. Its external destinations display the same Lucide `arrow-up-right` stroke vocabulary without the bundled box glyph; the icon is decorative and does not change link semantics.
- **Footer:** A Docusaurus Footer theme wrapper renders the single existing footer navigation configuration, plus official logo, shortened brand explanation, KAORI acronym, approved Website contact identity and OXY7 ORBITAL attribution. Existing public links and version/public-corpus safety constraints remain unchanged.
- **Acceptance:** Use existing browser/axe tests to check desktop/mobile, light/dark, spacing, heading identity, links/icons, footer, navigation and no overflow. CI success is **not** proof of human visual acceptance or rollback validation. A new exact-SHA admission and signed, approved RC are required before a single-slot public swap.

## Documentation Home UAT refinement — issue #57, concise copy and internal reference

- **Observed feedback:** The public RC.5 screenshots showed a wrapped publication notice heading, wrapped catalog descriptions in the four-column desktop layout, and an overly long contextual heading with a visible hash permalink.
- **Editorial treatment:** Use short truthful English labels and single-line desktop category summaries; keep the same eight approved publication topics, concept model, status labels, CTA anchors and no unverified product claim. At narrow viewports, responsive readability and accessibility take precedence over forced one-line display.
- **Product authority:** The conceptual explanation still derives from the canonical KAORI Platform Direction document in the application repository, but neither the public Home nor footer links to GitHub. Display the source name as non-interactive text on Home and omit its footer destination until a separately reviewed, release-qualified **real internal Docs page** exists. Do not invent a route, publicly expose engineering docs or switch on the disabled docs plugin.
- **Validation and deployment:** Existing browser six-viewport/two-theme Playwright and axe checks additionally require one visual line per catalog summary, visible contextual heading, and no GitHub authority link. Developer Check, new merged-SHA Full Admission, signed unique RC and exact-digest single-slot public swap remain mandatory. Human visual acceptance and rollback evidence must be recorded separately.

## Core Concepts staging implementation evidence — issue #3

- **Authority:** `OXY7O/KAORI` staging at
  `7272c81e495ef8e4d590355f1d1e6c4dd785eb91`.
- **Articles:** Five conceptual drafts in `content/core-concepts/`.
- **Sources:** `app/integrations/README.md`,
  `app/kubernetes/inventory/README.md`,
  `app/security_posture/README.md`,
  `app/artifact_registry/routes.py`, `app/access/README.md`,
  `docs/modules/integrations/UI_REFERENCE.md`, and
  `docs/rbac/README.md`.
- **Scope:** Provider counts, committed inventory, freshness,
  scoped Registry/Kubernetes correlation, and server authorization.
- **Boundary:** Source review does not prove release, live-provider
  readiness, browser UAT, or human acceptance.
- **Publication:** All five pages retain `draft: true`. The native
  version map `docs/PUBLISHED_VERSIONS.json` is empty, so no
  application guide or version selector enters public RC builds.
