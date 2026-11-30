import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function ReportsGenerationFlow() {
  return (
    <ArticleFlow
      topic="reports-generation"
      title="From a scoped request to an artifact"
      caption="Conceptual source-defined Reports lifecycle. Each transition depends on validation and readiness; runtime UAT remains pending."
      groups={[
        [
          {
            title: 'Exact asset and report contract',
            detail:
              'One authorized cluster or Object Storage system; supported sections and format',
            icon: 'layers',
          },
        ],
        [
          {
            title: 'Request admission',
            detail: 'Validate permission, scope and storage readiness',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Background JobExecution',
            detail: 'Collect evidence, then render the validated format',
            icon: 'clock',
          },
        ],
        [
          {
            title: 'Artifact outcome',
            detail: 'Storage publication evidence or a sanitized failure',
            icon: 'file-text',
          },
        ],
      ]}
    />
  );
}

export function ReportsReadinessFlow() {
  return (
    <ArticleFlow
      topic="reports-readiness"
      title="Storage readiness and explicit verification"
      caption="Conceptual source-defined boundaries, not evidence of a successful probe or permission to execute one."
      groups={[
        [
          {
            title: 'Background readiness refresh',
            detail: 'Lightweight probe and observation time',
            icon: 'clock',
          },
          {
            title: 'Authorized Verify Storage',
            detail: 'Explicit write, read and delete probe',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Shared readiness evidence',
            detail: 'Sanitized backend state, freshness and availability',
            icon: 'database',
          },
        ],
        [
          {
            title: 'Reports workspaces',
            detail:
              'Use evidence to distinguish available, degraded or blocked operations',
            icon: 'layers',
          },
        ],
      ]}
    />
  );
}
