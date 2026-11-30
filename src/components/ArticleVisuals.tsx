import React from 'react';
import DocsIcon, {type DocsIconName} from './DocsIcon';

export function ArticleCallout({children}: {children: React.ReactNode}) {
  return (
    <aside className="kaori-article-callout" aria-label="Editorial status">
      <span className="kaori-article-icon">
        <DocsIcon name="info" size={22} />
      </span>
      <div>{children}</div>
    </aside>
  );
}

type Concept = {
  title: string;
  question: string;
  description: string;
  icon: DocsIconName;
};

export function ConceptCards({items}: {items: Concept[]}) {
  return (
    <ol className="kaori-article-concepts" role="list">
      {items.map((item, index) => (
        <li key={item.title}>
          <div className="kaori-article-card-top">
            <span className="kaori-article-icon">
              <DocsIcon name={item.icon} size={20} />
            </span>
            <h3>{item.title}</h3>
            <span className="kaori-article-number" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
          </div>
          <p className="kaori-article-question">{item.question}</p>
          <p>{item.description}</p>
        </li>
      ))}
    </ol>
  );
}

export function EvidenceIllustration() {
  return (
    <figure className="kaori-article-figure">
      <div className="kaori-article-sources">
        {[
          {name: 'Monitoring signal', icon: 'clock'},
          {name: 'Inventory record', icon: 'server'},
          {name: 'Registry observation', icon: 'box'},
        ].map((source) => (
          <div className="kaori-article-node" key={source.name}>
            <DocsIcon name={source.icon as DocsIconName} size={24} />
            <span>{source.name}</span>
          </div>
        ))}
      </div>
      <div className="kaori-article-connector" aria-hidden="true" />
      <div className="kaori-article-node kaori-article-node--focus">
        <DocsIcon name="network" size={26} />
        <div>
          <strong>Verify identity and evidence</strong>
          <small>Source · scope · freshness · completeness</small>
        </div>
      </div>
      <div className="kaori-article-connector" aria-hidden="true" />
      <div className="kaori-article-node">
        <DocsIcon name="shield-check" size={26} />
        <div>
          <strong>Scope-aware investigation</strong>
          <small>Not proof of root cause or permission to act</small>
        </div>
      </div>
      <figcaption>
        Conceptual illustration of a fictional, read-only investigation. Connections
        represent evidence to evaluate, not verified dependencies or a synchronous
        execution pipeline.
      </figcaption>
    </figure>
  );
}

const operationalConcepts: Concept[] = [
  {
    title: 'Sources',
    question: 'Who owns the information?',
    description:
      'External systems remain authoritative for their data and supported operations. Identify the configured instance and scope.',
    icon: 'server',
  },
  {
    title: 'Context',
    question: 'Which records can be related?',
    description:
      'Use normalized identities and source-supported relationships. Similar names, timestamps, or labels do not establish a connection.',
    icon: 'network',
  },
  {
    title: 'Evidence',
    question: 'What was actually observed?',
    description:
      'Check committed observations, source, observation time, completeness, and missing or stale evidence.',
    icon: 'file-text',
  },
  {
    title: 'Governance',
    question: 'What action is allowed?',
    description:
      'Verify the target, authorization, impact, provider execution boundary, and auditable result before a supported action.',
    icon: 'shield-check',
  },
];

export function OperationalConcepts() {
  return <ConceptCards items={operationalConcepts} />;
}

type FlowNode = {title: string; detail: string; icon: DocsIconName};
type FlowTopic =
  | 'introduction'
  | 'capability'
  | 'authority'
  | 'evidence'
  | 'correlation'
  | 'governance';

type FlowDefinition = {
  title: string;
  caption: string;
  groups: FlowNode[][];
};

const conceptualFlows: Record<FlowTopic, FlowDefinition> = {
  introduction: {
    title: 'From source truth to shared context',
    caption: 'Conceptual evidence path, not a live architecture or mandatory pipeline.',
    groups: [
      [
        {
          title: 'Authoritative sources',
          detail: 'External data and execution',
          icon: 'server',
        },
      ],
      [
        {
          title: 'Normalize context',
          detail: 'Scope, identity and provenance',
          icon: 'network',
        },
      ],
      [
        {
          title: 'Commit evidence',
          detail: 'Observed state, time and outcome',
          icon: 'database',
        },
      ],
      [
        {
          title: 'Shared context',
          detail: 'Supported correlation and governance',
          icon: 'shield-check',
        },
      ],
    ],
  },
  capability: {
    title: 'Capability-first reading path',
    caption:
      'Conceptual hierarchy. A provider or instance does not imply operational readiness.',
    groups: [
      [
        {
          title: 'Operational question',
          detail: 'What needs to be understood?',
          icon: 'book-open',
        },
      ],
      [
        {
          title: 'Capability / domain',
          detail: 'Operational responsibility',
          icon: 'layers',
        },
      ],
      [
        {
          title: 'Provider',
          detail: 'Integration contract',
          icon: 'box',
        },
      ],
      [
        {
          title: 'Instance',
          detail: 'Configured connection and scope',
          icon: 'server',
        },
      ],
      [
        {
          title: 'Committed evidence',
          detail: 'Observation and freshness',
          icon: 'file-text',
        },
      ],
    ],
  },
  authority: {
    title: 'Three distinct responsibility boundaries',
    caption:
      'Conceptual observation path. External systems remain authoritative for data and execution.',
    groups: [
      [
        {
          title: 'External system',
          detail: 'Owns data, state and execution',
          icon: 'server',
        },
      ],
      [
        {
          title: 'Integration adapter',
          detail: 'Reads within scope and reports outcomes',
          icon: 'network',
        },
      ],
      [
        {
          title: 'KAORI',
          detail: 'Normalizes evidence, correlates and governs',
          icon: 'shield-check',
        },
      ],
    ],
  },
  evidence: {
    title: 'How observations become committed evidence',
    caption:
      'Conceptual evidence path; no specific schema, collection schedule or runtime guarantee.',
    groups: [
      [
        {
          title: 'Provider observation',
          detail: 'Source identity and collection scope',
          icon: 'server',
        },
      ],
      [
        {
          title: 'Normalization',
          detail: 'Validate the observation',
          icon: 'network',
        },
      ],
      [
        {
          title: 'Committed observation',
          detail: 'Provenance, time and outcome',
          icon: 'database',
        },
      ],
      [
        {
          title: 'Operational context',
          detail: 'View, correlation or report',
          icon: 'file-text',
        },
      ],
    ],
  },
  correlation: {
    title: 'Evidence before relationships',
    caption:
      'Conceptual relationship evaluation. Matching labels alone do not prove identity or dependency.',
    groups: [
      [
        {title: 'Source A', detail: 'Committed evidence', icon: 'server'},
        {title: 'Source B', detail: 'Committed evidence', icon: 'database'},
      ],
      [
        {
          title: 'Verify the relationship',
          detail: 'Identity and supporting evidence',
          icon: 'network',
        },
      ],
      [
        {
          title: 'Correlated context',
          detail: 'Scope-aware investigation',
          icon: 'file-text',
        },
      ],
    ],
  },
  governance: {
    title: 'From observation to auditable outcome',
    caption:
      'Conceptual decision path. Visibility does not grant permission; execution is conditional on validation and authority.',
    groups: [
      [
        {
          title: 'Observe and understand',
          detail: 'Asset, evidence freshness and impact',
          icon: 'clock',
        },
      ],
      [
        {
          title: 'Request and validate',
          detail: 'Explicit target, scope, permission and safety',
          icon: 'shield-check',
        },
      ],
      [
        {
          title: 'Authorized execution',
          detail: 'External provider or engine executes',
          icon: 'terminal',
        },
      ],
      [
        {
          title: 'Record outcome',
          detail: 'Verified, failed, partial or unverified evidence',
          icon: 'file-text',
        },
      ],
    ],
  },
};

export function ConceptualFlow({topic}: {topic: FlowTopic}) {
  return <ArticleFlow topic={topic} {...conceptualFlows[topic]} />;
}

export function ArticleFlow({
  title,
  caption,
  groups,
  topic,
}: FlowDefinition & {topic: string}) {
  const linear = groups.length <= 4 && groups.every((group) => group.length === 1);
  return (
    <figure className="kaori-article-figure kaori-visual-flow" data-topic={topic}>
      <div className="kaori-visual-flow__title">{title}</div>
      <ol
        className="kaori-visual-flow__stages"
        data-layout={linear ? 'linear' : 'stacked'}
        role="list"
      >
        {groups.map((group, index) => (
          <li key={group[0].title}>
            <div
              className="kaori-visual-flow__group"
              data-parallel={group.length > 1 ? 'true' : 'false'}
            >
              {group.map((node) => (
                <div
                  className="kaori-article-node kaori-visual-flow__node"
                  key={node.title}
                >
                  <span className="kaori-article-icon">
                    <DocsIcon name={node.icon} size={22} />
                  </span>
                  <div>
                    <strong>{node.title}</strong>
                    <small>{node.detail}</small>
                  </div>
                </div>
              ))}
            </div>
            {index < groups.length - 1 && (
              <span className="kaori-visual-flow__arrow" aria-hidden="true">
                <DocsIcon name="arrow-right" size={18} />
              </span>
            )}
          </li>
        ))}
      </ol>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
