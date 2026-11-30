---
id: operations-center-jobs-and-lifecycle
title: Operations Center Jobs and Data Lifecycle
description: Inspect source-qualified jobs, infrastructure automation, archive evidence and protected Kubernetes administration.
draft: true
sidebar_position: 9
---

import {JobLifecycleFlow, ArchiveFirstFlow, SecretProtectionFlow, InfrastructureAutomationFlow} from '../../src/components/editorial/OperationsVisuals';

> **Editorial status:** Unpublished draft for Docs #161.
> Reviewed Application source does not prove runtime UAT, production availability or release acceptance.

## Purpose and boundaries

**Operations Center** composes read-only operational posture from the canonical Jobs, Infrastructure Automation, Data Lifecycle and Kubernetes Administration domains. It is not another Celery scheduler, retention engine or Kubernetes provider. The owning domain controls every command, policy, execution record and permission.

The Application source declares five workspace capabilities in App RC.16:

- **Overview:** Permission-filtered summary, visible when at least one permitted Operations Center domain is available.
- **Jobs:** JobExecution and worker/queue context; navigation requires `jobs.view`.
- **Infrastructure Automation:** Committed Kubernetes Lifecycle source, preflight, review Plan, host assets and association evidence; navigation requires `integrations.manage`.
- **Data Lifecycle:** Retention Policies, Archive History and Archive Storage; navigation requires `platform_operations.view_data_lifecycle`.
- **Kubernetes Admin:** Protected Secret Reveal administration; navigation requires `kubernetes_secrets.manage_reveal`.

Overview navigation can be admitted by any of `jobs.view`, `integrations.manage`, `platform_operations.view_data_lifecycle` or `kubernetes_secrets.manage_reveal`. These are _navigation_ permissions; actual route/asset/action authorization must be verified independently. A hidden card does not imply a domain or its data is absent.

## Task: inspect Operations Center Overview

1. Open **Operations Center → Overview** using an authorized account.
2. Review only the visible source-qualified Jobs, Infrastructure Automation, Data Lifecycle and Kubernetes Admin posture.
3. Inspect Jobs execution attention and persisted dispatch-policy attention separately. A failed policy may have no corresponding queued execution.
4. Compare Data Lifecycle **Policies Enabled**, **Active Archives / Jobs** and **Failed · 24H**. An archive and its creating job are not two independent business operations.
5. Follow the owning workspace to investigate warnings or blocked configuration.

**Expected result:** a permission-scoped summary of committed operational evidence. Overview does not call live Kubernetes, probe storage, inspect Celery topology, preview retention or create JobPolicies during GET. Unknown, missing or configuration-review state is not **Ready**.

## Task: investigate a canonical job

1. Open **Operations Center → Jobs** with `jobs.view`.
2. Select a registered JobDefinition and the exact permitted domain or infrastructure scope.
3. Inspect the canonical **JobExecution** record, queue, status, progress and final result.
4. Distinguish registration, dispatch, running, failure and completed **domain evidence**. Queued is not committed.
5. If recovery is needed, follow the owning domain's authorized Job Configuration and worker procedure.

The supported flow is **registered definition → domain authorization → JobExecution → Celery queue → domain executor → result/evidence**. Jobs owns policy, orchestration and lifecycle; Kubernetes, Object Storage, Registry, Reports and Analytics own their respective collectors and business actions. Manual or scheduled actions must not dispatch ad hoc Celery tasks or bypass resource permissions. A job's presence does not authorize schedule edits or manual execution.

<JobLifecycleFlow />

Job controls have distinct permissions: `jobs.execute` for manual dispatch,
`jobs.configure` for automatic policy updates, and `jobs.cancel` for eligible
cancellation requests. The registered definition may require additional domain
permissions. A failed dispatch-evidence write does not authorize duplicate
execution; inspect the committed JobExecution first.

## Task: review Infrastructure Automation

The App RC.16 source exposes **Operations Center → Infrastructure Automation**
as the provider-neutral control plane. Its first profile is Kubernetes
Lifecycle using Kubespray. Provider registration and immutable Git source
validation belong to **Integrations → Orchestration → Configuration Automation
→ Ansible**. Ansible executes; KAORI orchestrates; Git defines; Evidence proves.
Neither the workspace nor a source connection authorizes execution.

1. Open **Operations Center → Infrastructure Automation** with
   `integrations.manage`.
2. Select an exact Ansible connection. Review committed source validation,
   preflight and review-only Plan currentness. The connection registry
   defaults to five rows per page.
3. Inspect canonical JobExecution history only with independent
   `jobs.view`. Review committed host assets and Kubernetes associations
   only with independent `inventory.view`.
4. Distinguish pre-provision host identity and inventory assignment from
   Kubernetes Cluster and NodeInventory observed by the owning Kubernetes
   collector.
5. Treat a source-only, stale or unqualified execution context as Blocked.
   A current review Plan, inventory fingerprint or cluster association is
   not Run authorization.

<InfrastructureAutomationFlow />

**Host registration boundary:** the pinned source also contains separate,
permission-gated Register Host & Role, Edit and Retire Host routes for
non-production host inventory intent. Both `integrations.manage` and
`inventory.view` are required. These are committed inventory mutations,
not read-only GET operations or remote host changes. Scope, revision,
confirmation and CSRF checks remain source-owned. This guide does not
authorize enrollment, modification or retirement.

Provisioning, scale, upgrade, node maintenance and recovery are not
qualified by this source review. Credential-use authority, independently
verified SSH trust, worker and execution-environment admission, immutable
inventory and Plan, approval, target lock and independent Kubernetes
verification remain separate gates. A localhost facts pilot is not
remote provisioning evidence. No remote commands or actual host
identifiers belong in this draft.

## Task: interpret Data Lifecycle evidence

1. Open **Operations Center → Data Lifecycle** with the appropriate permission.
2. In **Retention Policies**, choose the registered domain and inspect the actual enabled/paused policy and **Preview**.
3. Read **Archive History** for artifact generation, checksum or manifest verification and any conditional cleanup outcome.
4. Review **Archive Storage** for verified profile-matching target evidence, not simply a reachable endpoint.
5. Inspect related JobExecution in **Jobs** if separately authorized; Data Lifecycle does not operate a second worker ledger.

The reviewed routes require `platform_operations.view_data_lifecycle` for the workspace and Preview, `platform_operations.manage_data_lifecycle` for policy saves, archive execution and re-verification, and `platform_operations.export_data_lifecycle` for archive download. View access alone does not authorize a mutation or export.

The source declares nine registered archive adapters, but destructive source cleanup is separately admitted for each domain. Some are archive-only or manual-only; an enabled UI does not grant blanket deletion. Policy absence, paused state, an active conflicting execution, unverified archive or unknown storage must fail closed. **Reachable is not a verified archive**; a successful connection test does not prove retained data integrity or restore eligibility.

<ArchiveFirstFlow />

The legacy Settings Data Lifecycle route is redirect-only. The active retention and archive policy workspace belongs to Operations Center.

## Task: review Kubernetes Admin protection

1. Open **Operations Center → Kubernetes Admin** only with the required management permission.
2. Inspect the **Overview** and **Secret Reveal** policy tabs.
3. Check the global protection gate, eligible Kubernetes cluster, cluster credential readiness and namespace policy coverage.
4. Treat missing cluster credentials, disabled global gate or failed namespace retrieval as **Blocked**, not as empty or Ready.
5. For an independently authorized reveal, use the owning protected Kubernetes workflow and its approval/audit gates. Do not request a reveal merely to inspect policy readiness.

**Expected result:** a review of setup and policy readiness, never a Secret value. Operations Center does not own Kubernetes Secret content or grant a viewer the ability to reveal it. Do not enable permissive policies or bypass approvals to make the status appear healthy.

<SecretProtectionFlow />

## Troubleshooting and evidence interpretation

- **Overview unavailable:** Check the owning domain's permission, not just the sidebar.
- **Job pending or failed:** Inspect canonical queue/worker and domain result without dispatching directly from HTTP.
- **Unexpected execution count:** Check create-or-attach and deduplication before claiming a missing or duplicate job.
- **Automation source or Plan blocked:** Review the selected connection, source evidence and independent execution prerequisites; never bypass a missing gate.
- **Storage reachable but not verified:** Confirm checksum and manifest evidence for the currently configured archive profile.
- **Retention blocked:** Check policy state, Preview, job concurrency, source-specific cleanup admission and history.
- **Secret Reveal blocked:** Verify eligible cluster credential, global gate and namespace policy, not Secret contents.
- **Unknown or stale:** Distinguish incomplete collection from a completed observed zero.

Use sanitized evidence timestamps and scoped job references in support channels. Never include private storage URLs, credentials, production target details, Secret identities or reveal results in public documentation.

## Source and publication applicability

Source authority: `app/platform_operations/README.md`, `app/platform_operations/jobs/README.md`, `app/platform_operations/data_lifecycle/README.md`, `app/common/workspace_navigation_catalog.py` and owning route permissions in Application `v0.3.0-rc.3@197a7f7e598c111592a8ae36388865cd3aacf541`.

The original App RC.3 source review is retained. Infrastructure Automation navigation, Overview permissions, workspace read boundaries and source-only host enrollment were additionally reviewed against published App RC.16 at `b192af454ff0bbbbc9fd6e07296842f1b5ce5fa6`: `app/infrastructure_automation/routes.py`, `app/infrastructure_automation/host_routes.py`, `app/platform_operations/overview/routes.py`, and the lifecycle workspace, committed-assets and host-enrollment architecture contracts.

The Jobs, Data Lifecycle and Kubernetes Administration route files were also rechecked at RC.16 and are byte-identical to RC.3. The permission review includes separate job commands and lifecycle read, mutation and export routes.

Published App RC.16 remains **UAT pending**; source-only review does not establish runtime qualification. This article requires independent source review, real role/cluster/job/archive/Secret and Infrastructure Automation positive and denied browser tests, license and sanitization checks, accepted Docs candidate applicability and Human Acceptance before publication. It remains `draft: true`, excluded from public Docs RC and stable `/v0.3/`.
