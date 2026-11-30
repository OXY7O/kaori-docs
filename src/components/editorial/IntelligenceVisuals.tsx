import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function IntelligenceEvidenceFlow() {
  return (
    <ArticleFlow
      topic="intelligence-evidence"
      title="From committed facts to Intelligence findings"
      caption="Conceptual ownership model. Evaluation depends on qualified source evidence; a catalog definition does not prove an evaluator is running."
      groups={[
        [
          {
            title: 'Operational domains',
            detail: 'Own facts, lifecycle and committed evidence',
            icon: 'database',
          },
          {
            title: 'Rule Catalog',
            detail: 'Owns canonical rule definitions',
            icon: 'book-open',
          },
        ],
        [
          {
            title: 'Intelligence evaluation',
            detail: 'Eligible source, asset, scope and freshness',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Finding and investigation',
            detail: 'Recommendation evidence, not proven remediation',
            icon: 'file-text',
          },
        ],
      ]}
    />
  );
}

export function AcceptedRiskFlow() {
  return (
    <ArticleFlow
      topic="intelligence-accepted-risk"
      title="Accepted Risk changes alert eligibility, not finding truth"
      caption="Conceptual governance model. Only a valid time-bounded exception changes eligible AlertCase promotion; the finding remains visible."
      groups={[
        [
          {
            title: 'Active recommendation',
            detail: 'Underlying finding and evidence remain intact',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Accountable exception',
            detail: 'Exact rule and asset or selected finding keys, reason and expiry',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Eligible AlertCase promotion',
            detail: 'Suppressed only within valid scope and active window',
            icon: 'clock',
          },
        ],
        [
          {
            title: 'Expiry or revocation',
            detail: 'Normal eligibility returns on reconciliation',
            icon: 'check',
          },
        ],
      ]}
    />
  );
}

export function AutomationGovernanceFlow() {
  return (
    <ArticleFlow
      topic="intelligence-governance"
      title="Governance preparation is not execution authorization"
      caption="Conceptual authorization boundary. Infrastructure execution is default-deny; no provider action is implied by an approved governance record."
      groups={[
        [
          {
            title: 'Qualified evidence',
            detail: 'Candidate, runbook contract and environment binding',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Accountable decision',
            detail: 'Permissioned review and immutable approval or rejection',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Execution gate',
            detail: 'Governance Only blocks infrastructure execution',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Conditional worker admission',
            detail: 'Separate authorization, policy and worker revalidation',
            icon: 'terminal',
          },
        ],
      ]}
    />
  );
}
