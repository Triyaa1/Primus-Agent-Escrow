export interface DemoDeliverableFixture {
  slug: string;
  label: string;
  displayDomain: string;
  contentType: 'application/json' | 'text/plain';
  body: Record<string, unknown> | string;
}

export const DEMO_DELIVERABLE_FIXTURES: Record<string, DemoDeliverableFixture> = {
  'github-pr-merged': {
    slug: 'github-pr-merged',
    label: 'GitHub PR #142 (Merged · 7 commits)',
    displayDomain: 'api.github.com (demo fixture)',
    contentType: 'application/json',
    body: {
      number: 142,
      title: 'Implement staking rewards indexer and batch claim route',
      state: 'merged',
      merged: true,
      commits: 7,
      changed_files: 14,
      ci_status: 'passing',
      repository: 'meridian-labs/protocol-api',
      merged_at: '2026-12-20T16:42:10Z',
    },
  },
  'github-pr-open': {
    slug: 'github-pr-open',
    label: 'GitHub PR #148 (Open · 2 commits — fails merge check)',
    displayDomain: 'api.github.com (demo fixture)',
    contentType: 'application/json',
    body: {
      number: 148,
      title: 'Draft gas optimization refactor',
      state: 'open',
      merged: false,
      commits: 2,
      changed_files: 5,
      ci_status: 'pending',
      repository: 'meridian-labs/protocol-api',
    },
  },
  'figma-design-handoff': {
    slug: 'figma-design-handoff',
    label: 'Figma Design System (Contains "Final" frame)',
    displayDomain: 'api.figma.com (demo fixture)',
    contentType: 'application/json',
    body: {
      name: 'Vektor Wallet Onboarding v2',
      lastModified: '2026-12-21T09:15:00Z',
      version: '2.4',
      frames: ['Cover', 'Wireframes', 'Components', 'Final'],
      primaryFrame: 'Final',
      componentCount: 84,
      status: 'READY_FOR_DEV',
    },
  },
  'notion-spec-delivered': {
    slug: 'notion-spec-delivered',
    label: 'Notion Public Spec (Contains "DELIVERED")',
    displayDomain: 'notion.so (demo fixture)',
    contentType: 'text/plain',
    body: [
      'Security Audit Remediation Report — Milestone 2',
      'Status: DELIVERED',
      'Scope: Reentrancy guards, access control checks, invariant test suite.',
      'All 11 medium and low findings resolved and verified against commit 9a4f12c.',
    ].join('\n'),
  },
};

export function getDemoFixtureByUrl(url: string): DemoDeliverableFixture | null {
  const prefix = '/api/demo-deliverable/';
  const idx = url.indexOf(prefix);
  if (idx === -1) return null;
  const slug = url.slice(idx + prefix.length).split('?')[0].split('#')[0];
  return DEMO_DELIVERABLE_FIXTURES[slug] ?? null;
}
