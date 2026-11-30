import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function SecurityEvidenceFlow() {
  return (
    <ArticleFlow
      topic="security-evidence"
      title="Security consumes independent committed evidence"
      caption="Conceptual ownership model. Registry scanner and runtime evidence have separate qualification; neither proves complete exposure or exploitability."
      groups={[
        [
          {
            title: 'Artifact Registry',
            detail: 'Committed scanner CVEs, packages, digests and scan generation',
            icon: 'database',
          },
          {
            title: 'Runtime correlation',
            detail: 'Qualified Registry and Kubernetes workload observations',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Security Posture',
            detail: 'Source permission, coverage and independent evidence readiness',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Read-only investigation',
            detail: 'Grouped findings and authorized source-domain links',
            icon: 'file-text',
          },
        ],
      ]}
    />
  );
}

export function SecurityFreshnessFlow() {
  return (
    <ArticleFlow
      topic="security-freshness"
      title="Independent evidence clocks"
      caption="Conceptual freshness boundaries. A successful collection job can reuse an older scan; runtime correlation and Refresh View cannot renew scanner evidence."
      groups={[
        [
          {
            title: 'Provider scan',
            detail: 'Owns scan completion and vulnerability evidence',
            icon: 'clock',
          },
          {
            title: 'Security Sync',
            detail: 'Collects or reuses provider reports; records job outcome',
            icon: 'file-text',
          },
          {
            title: 'Runtime correlation',
            detail: 'Qualifies committed input generations separately',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Committed qualification',
            detail: 'Oldest usable scan age, coverage and runtime readiness',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Refresh View',
            detail: 'Reads committed evidence; does not launch a scan or job',
            icon: 'layers',
          },
        ],
      ]}
    />
  );
}

export function SecurityInvestigationFlow() {
  return (
    <ArticleFlow
      topic="security-investigation"
      title="From overview highlights to authorized source investigation"
      caption="Conceptual navigation path. Three highlights are not the full finding set; source-domain detail requires independent permission."
      groups={[
        [
          {
            title: 'Security Overview',
            detail: 'Qualified summary and up to three severity-ordered highlights',
            icon: 'layers',
          },
        ],
        [
          {
            title: 'Findings registry',
            detail: 'Search, severity filter and canonical pagination',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Source authorization',
            detail: 'Separate Artifact Registry permission for impact detail',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Registry impact investigation',
            detail: 'Exact CVE, digest and qualified runtime binding evidence',
            icon: 'network',
          },
        ],
      ]}
    />
  );
}
