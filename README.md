<p align="center">
  <img src="static/branding/kaori-logo.svg" alt="KAORI" width="112" />
</p>

<h1 align="center">KAORI Docs</h1>
<p align="center"><strong>Knowledge, Automation, Operations, Resilience &amp; Intelligence</strong></p>
<p align="center">
  <a href="https://github.com/OXY7O/kaori-docs/actions/workflows/quality.yml">
    <img alt="Full Admission on main" src="https://github.com/OXY7O/kaori-docs/actions/workflows/quality.yml/badge.svg?branch=main" />
  </a>
  <a href="https://github.com/OXY7O/kaori-docs/releases">
    <img alt="Documentation release candidates" src="https://img.shields.io/badge/release-RC%20review-7C3AED" />
  </a>
  <a href="LICENSE">
    <img alt="Software source license: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-blue" />
  </a>
</p>
<p align="center">Understand the platform, its evidence, and its operational workflows.</p>

<p align="center">
  <a href="https://docs.kaori.cloud/">Explore the Documentation</a> ·
  <a href="https://kaori.cloud">KAORI Website</a> ·
  <a href="https://app.kaori.cloud">Open Application</a>
</p>

## What is KAORI?

Infrastructure operations span many tools. Workloads, storage, monitoring, and source control each provide part of the picture, making it difficult to see the broader operational context.

**KAORI connects context, recorded evidence, and governed workflows across those systems.** It helps teams understand relationships, coordinate operational work, and make decisions with traceable information—without replacing the tools they already trust.

This repository contains the **public KAORI Documentation**, a static, read-only site maintained separately from the Website and authenticated Application. It does not connect to live infrastructure providers, authenticate operators, or define product behavior.

## What you'll discover

- **Getting started and core concepts:** Understand platform purpose, source authority, and committed evidence.
- **Product and integration guides:** Explore the intended manual's capability and provider organization.
- **Administration and operations:** Learn the documentation scope for permissions, governed workflows, and safe operational practices.
- **Troubleshooting and reference:** Follow the evolving manual as supported behavior is reviewed and qualified.

The public site currently provides release-neutral orientation and an [RC review walkthrough](https://docs.kaori.cloud/rc-review). The complete product manual is in preparation. Docs release candidates identify the documentation artifact, not an accepted stable Application release. Version-qualified guides and search remain subject to separate publication approval.

## Run the documentation locally

The documentation site is built with **Docusaurus, TypeScript, and React**, following KAORI's Violet visual design. Public articles belong in `content/`; repository engineering guidance in `docs/` is not a public site content source.

For a ready-to-use development environment, open the project in VS Code and select **Dev Containers: Reopen in Container**.

Alternatively, use **Node.js 22** and **npm 10**:

```bash
npm ci
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). See the [development guide](docs/DEVELOPMENT.md) for setup, quality checks, and troubleshooting.

## Feedback and contributions

Have an idea or noticed a documentation problem? Share a non-security report in [Docs Issues](https://github.com/OXY7O/kaori-docs/issues). Proposals are reviewed by the maintainers; submitting one does not mean it is automatically accepted.

Want to suggest a change? Start with the [organization contribution guidance](https://github.com/OXY7O/.github/blob/main/CONTRIBUTING.md) and [Docs development guide](docs/DEVELOPMENT.md). External code acceptance remains controlled pending community-launch and rights review; a passing hosted fork check does not automatically approve or merge a contribution.

For a potential security vulnerability, follow the [security reporting guidance](https://github.com/OXY7O/.github/blob/main/SECURITY.md) and use a verified private reporting channel rather than a public issue.

## License and project resources

KAORI-authored Docs **software source** is available under the [Apache License 2.0](LICENSE). Approved original public documentation prose is separately licensed under [Creative Commons Attribution 4.0 International](CONTENT_LICENSE.md). KAORI names, logos, brand artwork, internal engineering material, and third-party assets are not included in those grants unless separately authorized. See [NOTICE](NOTICE) for the applicable distinctions and attribution.

For more details, explore the [documentation architecture](docs/ARCHITECTURE.md), [content safety](docs/CONTENT_SAFETY.md), [CI/CD guidance](docs/CI_CD.md), [release and delivery process](docs/DELIVERY.md), and [deployment guide](docs/RELEASE_DEPLOYMENT.md). Browse [GitHub Releases](https://github.com/OXY7O/kaori-docs/releases) for documentation release candidates; stable publication is separately governed.
