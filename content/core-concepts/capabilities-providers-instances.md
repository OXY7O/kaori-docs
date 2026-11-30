---
id: capabilities-providers-instances
title: Capabilities, Providers, and Instances
description: Learn the KAORI capability-first information architecture without confusing providers with product capabilities.
slug: /core-concepts/capabilities-providers-instances
draft: false
sidebar_position: 1
---

> **Unreleased / not stable:** Conceptual editorial review against Application v0.3.0-rc.16 source. Application runtime UAT remains pending; no supported feature, permission or live operational result is asserted.

## Why KAORI starts with capabilities

A capability is an operational responsibility, not the name of a vendor. KAORI organizes infrastructure information by the work an operator needs to understand or perform. A provider integration contributes information or execution to that capability; a configured instance identifies a particular connection and scope.

The hierarchy is:

1. **Capability or domain:** the operational purpose, such as infrastructure inventory, integration management, or controlled operational workflows.
2. **Provider:** an external technology that exposes information or supported operations through a defined integration contract.
3. **Instance:** a configured connection to that provider, with its own identity, environment, permissions, source scope, and collection state.

For example, **Integrations → Registry → Harbor** illustrates the hierarchy: Registry is the capability, Harbor is an example provider, and a configured connection represents an instance. This is a conceptual naming example, **not** a claim that a particular Registry workflow is supported in the currently deployed application.

## Why the distinction matters

An operator should not need to learn a completely different global navigation model for every external system. Capability-first organization helps different sources contribute to a consistent asset and evidence model while preserving their distinct contracts.

The layers must not be collapsed:

- A capability is not a promise that every provider is supported.
- A provider name does not establish that an instance is connected or healthy.
- An instance listed in inventory is not proof that its most recent collection is complete.
- Visibility of an asset does not authorize a state-changing operation.

## A conceptual reading path

```text
Operational question
      |
      v
Capability / domain
      |
      v
Provider integration contract
      |
      v
Configured instance + scope
      |
      v
Committed evidence and freshness
```

The diagram is **conceptual**, not a representation of an actual KAORI deployment.

## What an operator should verify

When reading an integration-backed page, first identify the capability and the configured source instance. Then check the environment, collection scope, last observation time, known limitations, and permissions before interpreting a result.

A provider remains authoritative for the data and execution it owns. KAORI is responsible for connecting that information through normalization, provenance, cross-domain context, and governance—not for copying the provider's entire product.

**Source authority:** [KAORI Platform Direction](https://github.com/OXY7O/KAORI/blob/b192af454ff0bbbbc9fd6e07296842f1b5ce5fa6/docs/product/README.md), especially _Capability-first, not product-first_ and _Integration through explicit adapters_. This article requires release applicability and editorial approval before public publication.

## Illustrative scenario

Suppose two providers contribute observations to an inventory capability. Their configured instances can have different permissions, source scopes and collection outcomes. Compare those scopes before combining evidence; a provider appearing in a catalog is not proof of a healthy instance.

This is a fictional example of the principle, not a verified App workflow or an instruction to change infrastructure.
