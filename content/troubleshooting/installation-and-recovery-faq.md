---
id: installation-and-recovery-faq
title: Installation and Recovery FAQ
description: Recognize setup and lifecycle failures, preserve existing data, and choose a safe next action.
draft: true
sidebar_position: 3
---

> **Applicability:** Unpublished editorial draft for Docs #129. The native
> local CLI was exercised on an isolated Development candidate; this is
> not a supported stable installer or a server recovery runbook.
> The canonical recovery-resume improvement is still awaiting functional
> qualification. Verify the installed revision and command help before use.

## Before troubleshooting

Identify your execution mode (Development, Staging or Production), exact
installed source or release, and the first failing stage. Local CLI examples
below apply only to the isolated native Development candidate. Dev Container,
standalone RC and governed server adapters have separate operating contracts.

Use a private interactive terminal for secret prompts. Replace
`PROJECT_NAME` with the intended isolated project identifier. Never share
recovery shares, root tokens, resolved environment values or raw logs.
Do not remove volumes, reset databases, edit lifecycle receipts or initialize
an already initialized Secret Store to recover from an error.

## Installation and startup

### Why is the clone or setup slow?

A checkout on a Windows-mounted filesystem may incur substantial Git and
build I/O overhead. For the isolated Linux/WSL CLI candidate, use a separate
clean checkout on the Linux filesystem. Do not copy an existing checkout's
ignored credentials or state. Check the actual clone/build progress before
interrupting; a slow build is not proof of a failed installation.

### Installation says the target already exists. Should I reinstall?

No. This protects existing state. Identify whether installation completed,
whether a safe resume boundary exists, or whether a write was interrupted.
Use the exact target and its original source revision.

```bash
./kaori status --project PROJECT_NAME
```

For a verified fresh installation continuation, use the supported
`resume` command. A partial write requires operator inspection, not
automatic replay or deletion. Do not reuse a populated project as a virgin
target.

### Startup provisioning rejects the root token. Can I retry?

The transient bootstrap root token is not an unseal share or an
application administrator password. Use only the correct authorized root
token for the intended initialized provider, in a private terminal.

A generic startup-delivery failure does not establish that no writes
occurred. The reviewed provisioning implementation checks root authority
before creating provider resources, but a later failure may have already
written provider objects or protected material. The existing attempted
bootstrap receipt intentionally blocks blind resume without a verified
schema boundary.

Keep the target and all receipts. An authorized operator must verify the
exact source, cluster identity, virgin schema, empty protected delivery
directory, retained runtime input and unmodified provider plan before
using the existing guarded bootstrap continuation. If any evidence is
missing or partial writes are present, stop and request inspection.
Do not delete the attempted receipt, regenerate keys, reset the database,
or initialize the provider again.

After successful bootstrap, use the normal supported resume/startup
procedure and verify the initial administrator, schema and runtime ACL,
internal registration, workers and HTTP readiness. Safe canonical retry
after a rejected pre-write root token remains a follow-up candidate;
do not assume the generic error automatically permits retry.

### The application started, but is it ready?

Run the read-only diagnostic in a second terminal while foreground web
is serving:

```bash
./kaori doctor --project PROJECT_NAME
```

Expected local candidate markers:

```text
SECRET_STORE_STATUS=PASS
WORKER_ADMISSION=PASS 10/10
BEAT_CONTAINER=PASS
HTTP_READINESS=PASS
```

These establish basic readiness, not complete business functionality.
Verify browser sign-in, actual queue execution and the intended provider
workflow. Beat running is not proof of task completion: compare dispatch
evidence with successful execution in the relevant worker. First-login
password replacement applies to a new administrator, not an existing
recovered account.

### Why is there a Flask development-server warning?

The isolated source-development CLI deliberately serves a foreground
Flask development process. It is not a production WSGI server.
Use the separately admitted immutable server adapter for governed
Staging and Production operation.

## Configuration and restart

### I edited .env. Why did the setting not change?

Container creation environment values are not refreshed by restarting an
existing container. The reviewed local CLI start/restart uses
`--no-recreate` for normal existing-state operation. Editing a file does
not prove that a running web process or worker has consumed the change.

Configuration application requires validated, targeted recreation of affected
consumers after draining work. Preserve unaffected database, Redis and
Secret Store services, volumes and identity. Do not treat database
credentials, provider secrets or bootstrap settings as ordinary application
configuration. The planned `kaori config show|validate|diff|apply` interface
(App #5643) is not available at the reviewed baseline; do not run it as if
released. Follow the admitted configuration contract for your adapter.

## Backup, recovery and upgrade

### Does a successful backup prove recoverability?

No. Checkpoint capture must be followed by independent recovery verification.
The native local candidate captures a quiesced application database,
encrypted provider storage, instance artifacts and source/version references.
Keep independent recovery custody and any external configuration/artifacts
outside that checkpoint as required by the operating contract.

After stopping foreground web, draining jobs and excluding external writers,
the admitted local review procedure uses:

```bash
./kaori backup --project PROJECT_NAME
```

`NATIVE_CHECKPOINT_CAPTURED=PASS` means capture succeeded, not that every
recovery dependency has been proven. The command leaves database and Redis
running; stop the source completely before independent recovery. Never
activate two recovered peers with the same provider cluster identity.

### Restore stopped while entering an unseal share. Can I run restore again?

A missing or rejected key may produce an OpenBao HTTP 400 response.
If the data-restoration stage completed, repeating restore is correctly
refused because the target is no longer virgin. Do not delete the target,
reinitialize the provider or change receipts.

Keep the original source and same-cluster peers stopped. Use the original
distinct authorized recovery shares, never shares from a different installation.

| Observed boundary | Safe next action |
| --- | --- |
| Data restore completed; no protected material write attempted | Confirm exact source and recovery boundary; use an admitted continuation |
| Material recovery completed; no application admission write attempted | Continue admission through the guarded lifecycle |
| Data, material or admission write interrupted without completion evidence | Stop and preserve the target; request authorized inspection |
| Original source or same-cluster peer active | Do not activate recovery; establish source exclusion first |

The reviewed recovery-resume candidate (App PR #5646) is designed to expose:

```bash
./kaori resume --project PROJECT_NAME
```

This command is **candidate behavior**, not an available recovery command
at the earlier baseline. The earlier revision has guarded internal recovery
actions documented in the owning Application runbook; do not bypass its
checks or change the checkout/receipts to obtain a newer CLI mid-recovery.

After successful admission, explicitly start the recovered application,
then run doctor and verify the existing account and intended application data.

### Upgrade refuses an attached branch or a changed source. Why?

The native local application upgrade requires a clean isolated detached
checkout at the recorded installed SHA and an exact reviewed descendant.
An attached branch, same SHA, unrelated history, altered existing migration
history or deployment/startup authority changes must be refused.

Do not checkout the upgrade destination manually. Fetch the reviewed
candidate without moving the current checkout, verify the installed SHA,
and detach at that same SHA when required. After job drain, use the
canonical upgrade with the approved descendant:

```bash
./kaori upgrade --project PROJECT_NAME --to REVIEWED_DESCENDANT_SHA
```

`APP_UPGRADE=PASS` confirms the upgrade admission boundary; start the
application separately and verify doctor and browser behavior. This local
candidate is not a provider-image upgrade or a general production
deployment upgrade.

### How do I roll back after an upgrade?

Use the retained pre-upgrade paired checkpoint. Do not downgrade a mutated
database in place or rewrite the installed source receipt. Stop the upgraded
source completely. Prepare a separate virgin checkout at the checkpoint's
exact original source and choose a new project and unused loopback port.
Restore the original paired state with original recovery custody.

```bash
./kaori restore --project NEW_PROJECT --port NEW_PORT --checkpoint /absolute/private/checkpoint
```

After `NATIVE_RECOVERY_ADMISSION=PASS`, review non-secret settings, start
the recovered application, verify doctor, original account and expected
source-specific behavior. Keep the prior source stopped and retain
checkpoints until explicit cleanup approval.

## Safe recovery decision flow

```text
Setup or lifecycle error
         |
         v
Identify mode, exact source and last verified stage
         |
         v
Is there an admitted continuation boundary?
       /   \\
     Yes    No / uncertain
      |          |
      v          v
Guarded resume   Stop and preserve state
      |          |
      v          v
Verify admission Authorized investigation
      |
      v
Start, doctor and verify intended functionality
```

**Diagram description:** Continue only from a verified recovery boundary.
If the state is uncertain or a write was partially completed, preserve
evidence and request authorized investigation instead of replaying it.

## Escalation and maintenance

Record the command name, sanitized first error, failed stage, exact source,
whether a checkpoint was captured, and which readiness checks passed.
Keep sensitive operational receipts outside public support channels.
Cleanup is an explicit operation after acceptance: inventory the intended
disposable resources and retain accepted targets and protected recovery
custody. Never use global Docker prune or destructive resets as a shortcut.

## Source and publication status

- Owner: Docs #129, using the troubleshooting structure from Docs #8.
- Application authority: #5636, #5629, #5640, #5643, #5632, #5624.
- Reviewed local baseline: `6b8fbb9b6ce2d80171c5e3ce8346076ed0dbe80e`;
  application upgrade example: `f6c7d7a790aa3ca0de8e730436f6b0c19852e6c3`.
- Recovery-resume candidate PR #5646: not independently functionally
  qualified. Configuration apply and normal native Dev Container/server
  installation remain separate workstreams.
- Detailed execution evidence remains on the owning Application issues,
  not in this article. No real operational identifiers or raw logs are included.
- Pending exact-release applicability, rights/sanitization review, existing
  Docs quality gates, browser/accessible review and publication approval.

Keep this article draft-only until those gates are satisfied.
