import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function JobLifecycleFlow() {
  return (
    <ArticleFlow
      topic="operations-jobs"
      title="Canonical job lifecycle and ownership"
      caption="Conceptual source-defined orchestration. Dispatch and queue state do not prove a completed domain operation."
      groups={[
        [
          {
            title: 'Registered JobDefinition',
            detail: 'Manual request or persisted scheduler policy',
            icon: 'book-open',
          },
        ],
        [
          {
            title: 'Domain authorization',
            detail: 'Permission and exact scope resolution',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Canonical JobExecution',
            detail: 'Create or attach; preserve deduplication',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Queue and domain executor',
            detail: 'Celery dispatch; business logic stays with its owner',
            icon: 'terminal',
          },
        ],
        [
          {
            title: 'Committed lifecycle evidence',
            detail: 'Progress, result and terminal state',
            icon: 'database',
          },
        ],
      ]}
    />
  );
}

export function ArchiveFirstFlow() {
  return (
    <ArticleFlow
      topic="operations-archive"
      title="Archive-first retention boundary"
      caption="Conceptual lifecycle. Archive Only does not imply cleanup permission; a reachable target is not verified archive evidence."
      groups={[
        [
          {
            title: 'Persisted policy and Preview',
            detail: 'Registered domain, scope and eligible source data',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Archive execution',
            detail: 'Canonical JobExecution and owning retention adapter',
            icon: 'box',
          },
        ],
        [
          {
            title: 'Verify archive',
            detail: 'Profile-matching artifact and manifest integrity',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Conditional cleanup',
            detail: 'Only where separately admitted by the source safety contract',
            icon: 'shield-check',
          },
        ],
      ]}
    />
  );
}

export function SecretProtectionFlow() {
  return (
    <ArticleFlow
      topic="operations-secret-protection"
      title="Policy readiness is not Secret access"
      caption="Conceptual protection boundary, not reveal instructions or authorization to expose a Secret."
      groups={[
        [
          {
            title: 'Administration policy',
            detail: 'Global protection, eligible cluster and namespace coverage',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Readiness evidence',
            detail: 'Missing credentials or failed namespace source block readiness',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Separate protected workflow',
            detail: 'Kubernetes Secrets owner; independent authorization and audit',
            icon: 'shield-check',
          },
        ],
      ]}
    />
  );
}
