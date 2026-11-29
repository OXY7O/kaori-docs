# KAORI Docs CI/CD

This is the Docs-specific implementation of [KAORI Engineering Delivery](https://github.com/OXY7O/KAORI/blob/main/docs/engineering/KAORI_DELIVERY_WORKFLOW.md) and the [KAORI Website CI/CD contract](https://github.com/OXY7O/kaori-website/blob/main/docs/CI_CD.md). It does not alter Application or Website workflows.

## Delivery notifications — #175

The shared **GitHub Actions** Telegram topic is a best-effort operator surface,
not admission, release, deployment or Human Acceptance authority. Reuse the
existing KAORI bot and the live-verified [Website #329](https://github.com/OXY7O/kaori-website/issues/329)
contract. The canonical Delivery Notifications observer runs on protected
`main` using a hosted runner, read-only metadata access and pinned checkout.
It does not run PR-controlled code or download PR artifacts. It cannot publish
or deploy Docs.

| Configuration                    | Scope                       |
| -------------------------------- | --------------------------- |
| TELEGRAM_BOT_TOKEN               | Organization Actions secret |
| TELEGRAM_CHAT_ID                 | Organization Actions secret |
| TELEGRAM_GITHUB_ACTIONS_TOPIC_ID | Organization Actions secret |
| TELEGRAM_NOTIFICATIONS_ENABLED   | Actions variable            |

Use the selected-repository organization configuration; a repository enable
variable may override the organization default. Missing/disabled configuration
skips safely. Do not print actual credentials or destination IDs.

| Governed boundary                         | Notification outcome                          |
| ----------------------------------------- | --------------------------------------------- |
| Current Ready Developer Check / promotion | Actionable failure only                       |
| Staging Full Admission                    | Admission PASS/failure; no deployment         |
| Opt-in or approved RC publication         | RC published/failure; no deployment           |
| Approved RC deployment                    | UAT required at event time, or failure        |
| Main Full Admission                       | Source admission/failure, not a stable tag    |
| Explicit production release               | Stable Release Complete or actionable failure |
| Manual stable recovery                    | Deployment outcome, not inferred acceptance   |

Docs admission includes Promotion Policy, Resolve Admission Evidence, Full
Admission, Container Admission, Browser Quality Evidence and Admission
Evidence. The existing exact-SHA evidence reuse and native release controls
remain unchanged. The observer recognizes canonical request-branch triggers
`kaori/rc-request` and `kaori/uat-request` only when their run SHA matches
current staging; it distinguishes them from ordinary staging admission.
With #177, the composite staging admission/publisher/deployer emits one
consolidated delivery event. Publication alone is not deployment; UAT Required
requires actual successful deployment and exact signed candidate identity.
If automatic publication succeeds but deployment fails or is incomplete,
report the blocked boundary instead of a successful UAT notification.
Production Release (#178) is the only normal stable request. One
consolidated Stable Release Complete requires successful request validation,
production reconciliation/publication job and matching stable record with
verified target evidence and exact run identity. Separate manual recovery
reports its deployment outcome. Missing identity is incomplete evidence,
not a success claim.

The observer uses completed run metadata (including canonical run-name
suffixes), current governed heads and exact run attempts. Draft, routine
PR-success, cancelled and superseded events are silent. Messages identify
the run's update timestamp (UTC), not current UAT state; retrospective UAT
readiness requires checking current acceptance. Receipt artifacts retain
only the source run/attempt for 30 days. One unnotified event per invocation
is selected within a two-hour lookback. Deduplication is best effort, not
exactly-once: delayed scheduling, backlog, outage or failed receipt upload
can cause missed or repeated delivery. Telegram failure never changes
admission or release outcomes.

After source promotion, use the GitHub Actions UI on `main`: first run
Delivery Notifications with `transport_test=true` for connectivity only;
then leave it false to observe actual delivery. Verify the intended topic
and exact source run/attempt receipt. Schedule is every five minutes subject
to GitHub scheduling delays. Observe natural failures during normal
operation; do not deliberately fail governed pipelines or publish a release
for notification testing. Existing Developer Check and fresh Full Admission
execute the notification contracts; verified reuse remains bound to the
existing source-tree and validation-authority policy.

## Protected automatic staging delivery — #177

When the existing `KAORI_DOCS_AUTO_STAGING_ENABLED` variable is true in
the staging Environment, exact protected staging Full Admission can select
a signed RC and deploy that same digest to the already approved one-slot
Docs runtime. Activation is resolved on the Environment-bound runner;
the secure default is disabled. All six admission jobs must pass before
publication. The deployer independently revalidates the current run attempt,
publication job, exact source and tag, immutable signature/attestations,
#74 publication rights, #177 standing swap authority and current healthy
rollback baseline. Missing or revoked authority blocks before host mutation.
The old manual RC/approved request branches remain supported. No main push,
PR, arbitrary Release, or RC publication authorizes stable production.

## Runner eligibility (hosted admission candidate #80; verify actual runs)

| Workflow                                             | Runner selector                | Authority                           |
| ---------------------------------------------------- | ------------------------------ | ----------------------------------- |
| Developer Check: Route Checks                        | `ubuntu-24.04` (GitHub-hosted) | Issue-linked PR; #76 adopted        |
| Developer Check: Docs Validation                     | `ubuntu-24.04` (GitHub-hosted) | Trusted issue-linked PR; #82        |
| Full Admission: promotion policy and evidence lookup | `ubuntu-24.04` (GitHub-hosted) | Source validation / evidence reuse  |
| Full Admission: static, container, and browser       | `ubuntu-24.04` (GitHub-hosted) | Exact source SHA and executed gates |
| Full Admission: admission evidence                   | `ubuntu-24.04` (GitHub-hosted) | Immutable acceptance evidence       |
| Production Release: stable delivery                   | `platform-ci` (self-hosted)    | Privileged, separately authorized   |
| Release Candidate                                    | `platform-ci` (self-hosted)    | Separate approved release workflow  |
| Release Deployment                                   | `kaori-ci` (self-hosted)       | Approved release / SSH trust        |

**Self-hosted privileged jobs still require verified organization runner-group access for the public `OXY7O/kaori-docs` repository.** Label matching alone does not grant permission. Verify in GitHub repository Settings → Actions → Runners and organization runner groups, then require a real successful action run; do not repurpose/deregister the Application or Website runners. If CI remains queued, record BLOCKED rather than claiming PASS.

## Untrusted community PR runner boundary (#78)

External fork PRs targeting `kaori/staging` use `Community Fork Check`
as **feedback only**, on a read-only GitHub-hosted runner with exact
fork-head checkout, `npm ci --ignore-scripts`, formatting, TypeScript
and static Docusaurus build. This does not authenticate an external
contribution as governed KAORI source.

The canonical required `Route Checks` already runs on hosted
`ubuntu-24.04` under issue #76. It **fails** a fork in its first
source-identity step before checkout, rather than conditionally
skipping an otherwise required check. Hosted `Docs Validation`
remains dependent on that successful route and now also executes the
existing fork-boundary regression contract. No privileged runner is
used for those validation jobs; the separate release/publish/deploy
runner scope and authorizations above remain unchanged.

For a `main` promotion PR, hosted `Promotion Policy` explicitly
fails sources other than same-repository `kaori/staging`; downstream
admission depends on successful promotion policy. A real external-fork
negative test, effective ruleset and review enforcement, official
staging Full Admission, security UAT, and Human Acceptance remain
pending. This temporary holding integration is not a release approval.

## Developer Check

**Hosted Docs Validation dependency (#82):** This candidate integrates the previously validated `Docs Validation` runner switch from [PR #83](https://github.com/OXY7O/kaori-docs/pull/83). The existing locked npm, formatting, TypeScript, Docusaurus build, and conditional Docker/Trivy checks are unchanged. The failed older self-hosted run #42427835303 terminated during Docusaurus client build; a hosted job on PR #83 subsequently passed. The new combined head must independently pass its own Developer Check and does not prove unselected conditional runtime paths. Route Checks now also runs on hosted Ubuntu via the existing #76 / PR #77 source; fork-origin PRs still fail trusted pre-checkout validation.

`.github/workflows/developer-check.yml` is triggered on same-repo pull requests targeting `kaori/staging` (Draft and Ready). It verifies the canonical `kaori/<type>-<issue>-<slug>` branch; runs `git diff --check`; classifies changed paths and fails closed on unknown paths. Public site/source/configuration/workflow changes require committed lockfile, Node `22.23.2`, `npm ci`, Prettier, TypeScript `tsc --noEmit`, Docusaurus build and static boundary checks. Dependency authority changes additionally run `npm audit --audit-level=high`. An internal-only prose change avoids expensive full build; the routing job remains mandatory.

**Hosted npm dependency cache (#84):** The pinned `actions/setup-node` step now uses `cache: npm` to restore npm's download cache using the committed `package-lock.json`, matching existing Full Admission and Website patterns. `npm ci --no-audit --no-fund` still runs on every selected Docs Validation job; `node_modules`, static output, security findings, evidence and secrets are never cached. GitHub scopes cache access to the branch/PR ref. The cache is an untrusted performance optimization, not dependency authorization: a missing or evicted cache must result in an ordinary cold install and all existing gates must still run. **Initial cold-cache evidence:** [Developer Check #42439500869](https://github.com/OXY7O/kaori-docs/actions/runs/42439500869) completed SUCCESS on exact source `6461fee4d107343484a19211cf8191e4911f0c73`; setup-node reported `npm cache is not found`, followed by successful `npm ci`, Prettier, TypeScript and Docusaurus build, then saved approximately 45 MB of npm cache. This cold run does not yet demonstrate warm-cache time savings.

A lockfile cannot be generated by pretending `npm install` was `npm ci`. The #11 bootstrap lockfile was generated on the authorized self-hosted runner, reviewed, and committed to the combined #11/#12 branch. Developer Check now **only validates** the committed lockfile via `npm ci`; dependency updates must be issue-owned and re-admitted, with no automatic source mutations inside CI.

## Staging Full Admission

`.github/workflows/quality.yml` runs on pushes to `kaori/staging` and `main`; promotion PRs into `main` are allowed only from same-repo `kaori/staging`. Manual invocation is limited to those two refs and may require an accepted default-branch workflow bootstrap. Draft promotion PRs do not execute expensive admission until Ready.

A successful staging Full Admission must include:

- `Full Admission`: exact-source checkout, pinned Node, lock install, format, TS, npm security audit, production build, public output boundary.
- `Container Admission`: actual production-image runtime verification when a production `Dockerfile`/deploy adapter exists; otherwise explicit **NOT APPLICABLE** during #11/#12 foundation, never an image runtime PASS.
- `Browser Quality Evidence`: Playwright + axe in the existing pinned Microsoft browser image, all six KAORI viewport widths in two real color modes, responsive overflow, navigation, theme toggle, keyboard and WCAG automated rules. Attach screenshots/traces/results to exact run. Manual zoom and screen-reader review remain additional human acceptance.

For the hosted admission candidate under #80, the pinned Playwright container runs on an ephemeral `ubuntu-24.04` worker with Docker support; self-hosted checkout-ownership repair is skipped on GitHub-hosted workers. Validate the actual container image, browser result, runner identity, and artifact output before calling it PASS. A failed/cancelled/skipped browser gate never becomes admission success. There is **no host service or application deployment** in this workflow.

## Release/deployment boundary

The four canonical workflow names remain **Developer Check**, **Full Admission**, **Release Candidate** (#13), **Release Deployment** (#14). The #13 publisher authority and activation conditions are documented in [Immutable Release Candidate](RELEASE_CANDIDATE.md). The latter two must not be replaced with push-to-deploy scripts. Release Candidate requires separate repository-scoped registry metadata/secrets (#10), exact admitted SHA, signature, digest, vulnerability scan, SPDX SBOM and provenance. Release Deployment requires that accepted immutable candidate, manual approval, pinned SSH host identity, isolated `/opt/kaori-docs` runtime, health and verified rollback. Public `docs.kaori.cloud` DNS/TLS/shared-edge registration is separately authorized.

CI PASS on either hosted or self-hosted staging runners is **not staging VPS UAT**, browser Human Acceptance, stable main promotion or deployment verification.

## Retired one-time Environment credential diagnostic (#123)

The former `environment-credential-preflight.yml` workflow has been retired
after successful protected `staging` [run #44943864676](https://github.com/OXY7O/kaori-docs/actions/runs/44943864676)
and independently reviewed protected `production` [run #44949213342](https://github.com/OXY7O/kaori-docs/actions/runs/44949213342).
Both verified registry login, pinned SSH and the existing prepared target/receipt
**read-only**. Their historical logs and approval remain audit evidence, not
current CI or release gating. The diagnostic shell
`scripts/environment-credential-preflight.sh` is retained for explicitly
authorized troubleshooting, not an active GitHub Actions workflow.

The four enduring workflows above still enforce source admission and
signed release/deployment safety independently. Do not remove existing
repository-secret fallback or claim credential isolation fully complete:
[Docs #108](https://github.com/OXY7O/kaori-docs/issues/108) remains open
for separate deny/reject, scoped-secret retirement and associated acceptance.
No release, image publication, deployment or runtime mutation results from
retiring the diagnostic.

## Gate failure/recovery

1. Pin failing run URL, exact SHA, failing job, dependency and action versions.
2. Repair only the issue-owned work branch; do not bypass `npm ci`, dependency audit or browser failures.
3. Run a new exact-head Developer Check; review and merge to `kaori/staging`.
4. Collect the merged SHA Full Admission and browser artifacts. Runtime prerequisites absent for a release remain HOLD.
5. After issue #13/#14 and #10 security/preflight are complete, perform separate manual deployment with immutable rollback evidence, then human UAT before promotion.

**Observed 2026-11-02 (WIB):** GitHub Actions [Developer Check #41396567726](https://github.com/OXY7O/kaori-docs/actions/runs/41396567726) completed both Route Checks and Docs Validation successfully on exact SHA `f2e13e631c71fa416c6c2f1f95b2b3cea43f7e4c`; `platform-ci` runner access and a committed genuine lockfile are verified. This is not proof of `kaori-ci` runner accessibility, Full Admission, browser QA, staging host UAT or a release. The temporary one-time lockfile bootstrap helper was removed from source and must not become a canonical workflow. All newer commits require their own exact-head evidence. GitHub Project fields and native relationships require operator reconciliation where connector APIs cannot update them.
