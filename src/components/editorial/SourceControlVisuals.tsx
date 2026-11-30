import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function SourceIdentityFlow() {
  return (
    <ArticleFlow
      topic="source-control-identity"
      title="Repository identity is independent of installation access"
      caption="Conceptual grant relationships. Two installations may grant access to the same repository; losing one grant does not prove deletion or revoke another grant."
      groups={[
        [
          {
            title: 'Installation A',
            detail: 'Exact authorized grant scope A',
            icon: 'shield-check',
          },
          {
            title: 'Installation B',
            detail: 'Independent authorized grant scope B',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Installation-to-repository grants',
            detail: 'Separate effective-dated access relationships',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Provider-native repository identity',
            detail: 'Host and native ID, independent of mutable owner or name',
            icon: 'database',
          },
        ],
      ]}
    />
  );
}

export function RepositorySyncFlow() {
  return (
    <ArticleFlow
      topic="source-control-sync"
      title="Authorized collection to committed inventory"
      caption="Conceptual source-defined synchronization boundary. Only complete, current generations may publish; failed scans retain previous evidence without claiming freshness."
      groups={[
        [
          {
            title: 'Eligible GitHub installation',
            detail: 'Provider validation and independent authorization',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Canonical JobExecution',
            detail: 'Reserve installation-specific collection generation',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Authorized discovery',
            detail: 'Verify exact grant scope and complete collection',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Committed inventory',
            detail: 'Current generation publishes; product GET reads evidence',
            icon: 'database',
          },
        ],
      ]}
    />
  );
}

export function SourceRevisionFlow() {
  return (
    <ArticleFlow
      topic="source-control-revision"
      title="A mutable reference is not an immutable revision"
      caption="Conceptual evidence path. A committed exact SHA is an observation, not proof of the current GitHub branch tip or source-to-runtime lineage."
      groups={[
        [
          {
            title: 'Repository identity',
            detail: 'Verified provider-native repository ID',
            icon: 'database',
          },
        ],
        [
          {
            title: 'Observed branch pointer',
            detail: 'Mutable reference at collection time',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Exact repository-scoped SHA',
            detail: 'Immutable revision and observation timestamp',
            icon: 'file-text',
          },
        ],
      ]}
    />
  );
}
