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
