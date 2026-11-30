import React from 'react';
import {ArticleFlow} from '../ArticleVisuals';

export function SecretMetadataFlow() {
  return (
    <ArticleFlow
      topic="secrets-metadata"
      title="From approved Vault scope to safe committed metadata"
      caption="Conceptual source-defined collection. Provider readiness does not prove collection success; no Secret values, paths or credentials enter normal views."
      groups={[
        [
          {
            title: 'Vault authority',
            detail: 'Eligible instance and explicitly approved KV v2 mounts',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Governed collection',
            detail: 'Separate permission and canonical JobExecution',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Committed metadata',
            detail: 'Qualified scope, observation time and collection outcome',
            icon: 'database',
          },
        ],
        [
          {
            title: 'Read-only workspace',
            detail: 'Safe aggregates; missing or failed evidence is not zero',
            icon: 'layers',
          },
        ],
      ]}
    />
  );
}

export function PublicPkiFlow() {
  return (
    <ArticleFlow
      topic="secrets-public-pki"
      title="Independent public PKI evidence scopes"
      caption="Conceptual evidence boundaries. Neither issuer observations nor stored public certificates prove complete issuance, trust, revocation or delivery."
      groups={[
        [
          {
            title: 'Approved PKI mount',
            detail: 'Vault remains authoritative for issuance and material',
            icon: 'shield-check',
          },
        ],
        [
          {
            title: 'Public issuer observations',
            detail: 'Issuer metadata and public certificate posture',
            icon: 'file-text',
          },
          {
            title: 'Optional stored certificates',
            detail: 'Separate opt-in, validation and bounded collection',
            icon: 'file-text',
          },
        ],
        [
          {
            title: 'Independent committed evidence',
            detail: 'Separate scope, freshness and aggregate readiness',
            icon: 'database',
          },
        ],
      ]}
    />
  );
}

export function CertificateOverlapFlow() {
  return (
    <ArticleFlow
      topic="secrets-certificate-overlap"
      title="Public certificate identity overlap, not delivery proof"
      caption="Conceptual read-only comparison. A matching fingerprint proves identical observed public certificate bytes only; delivery and endpoint serving are not established."
      groups={[
        [
          {
            title: 'Vault stored certificate evidence',
            detail: 'Opted-in, approved and qualified committed source',
            icon: 'database',
          },
          {
            title: 'Kubernetes TLS Governance',
            detail: 'Independently authorized committed public TLS evidence',
            icon: 'database',
          },
        ],
        [
          {
            title: 'Qualified fingerprint comparison',
            detail: 'Independent permissions, freshness and source coverage',
            icon: 'network',
          },
        ],
        [
          {
            title: 'Aggregate overlap observation',
            detail: 'Identity only; no issuer origin or rotation conclusion',
            icon: 'file-text',
          },
        ],
      ]}
    />
  );
}
