import type { IconName } from '../components/Icon'

export interface Evidence {
  text: string
  href?: string
}

export interface Requirement {
  id: string
  /** What the job ad asks for, in a few words. */
  need: string
  /** The one thing to read at a glance, shown big on the front of the card. */
  badge: string
  icon: IconName
  kind: 'core' | 'bonus'
  /** "not-yet" = I don't have this yet; the evidence is the closest thing I've done. */
  status?: 'not-yet'
  /** Shown on the back of the card. Keep each line short. */
  evidence: Evidence[]
}

const LINKS = {
  secops: 'https://thuanykamers.github.io/secops-desktop/',
  secopsRepo: 'https://github.com/ThuanyKamers/secops-desktop',
  sistemaPetDocs:
    'https://skinny-protest-638.notion.site/Electronic-Time-Tracking-System-3373f2d9e43b80148ce6d1cb4740ea06',
  rubbleDocs: 'https://skinny-protest-638.notion.site/Rubble-Tracker-App-4033f2d9e43b80ec8bb6cf9546658e61',
  portfolio: 'https://thuanykamers.github.io/portfolio/',
  verifyIt: 'https://thuanykamers.github.io/verify-it/',
  verifyItPulls: 'https://github.com/ThuanyKamers/verify-it/pulls?q=is%3Apr+is%3Amerged',
  verifyItRepo: 'https://github.com/ThuanyKamers/verify-it',
  thisRepo: 'https://github.com/ThuanyKamers/project-vieww',
}

export const requirements: Requirement[] = [
  {
    id: 'frontends',
    need: 'Complex, fast frontends',
    badge: '3 live apps',
    icon: 'layers',
    kind: 'core',
    evidence: [
      { text: 'SecOps Desktop: SIEM query language, ~30-command terminal, 5 languages', href: LINKS.secops },
      { text: 'Sistema Pet: full-stack time tracking with 3 user roles', href: LINKS.sistemaPetDocs },
      { text: 'This page: Three.js loads only with the globe' },
    ],
  },
  {
    id: 'animation',
    need: 'Web animation',
    badge: 'GSAP · Three.js',
    icon: 'motion',
    kind: 'core',
    evidence: [
      { text: 'Portfolio: GSAP, Framer Motion and a Three.js globe', href: LINKS.portfolio },
      { text: 'This page: the globe, these cards and the video pipeline' },
    ],
  },
  {
    id: 'ux',
    need: 'UX research & design',
    badge: '3rd place',
    icon: 'user',
    kind: 'core',
    evidence: [
      { text: 'Startup Weekend field research: a car event and local dealerships (I did the dealerships)' },
      { text: 'Idea → MVP → pitch in 54 h: 3rd place' },
      { text: 'Became Verify It, with the survey results', href: LINKS.verifyIt },
      { text: 'Design Thinking (FIAP) · 2+ years in customer support' },
    ],
  },
  {
    id: 'network',
    need: 'REST & network models',
    badge: 'SRT → WebRTC',
    icon: 'network',
    kind: 'core',
    evidence: [
      { text: 'Meta API and OpenAI API in Sistema Pet' },
      { text: 'Node.js + Express API in Rubble Tracker', href: LINKS.rubbleDocs },
      { text: 'Pipeline demo on this page', href: '#pipeline' },
    ],
  },
  {
    id: 'git',
    need: 'Git, PRs & CI/CD',
    badge: '46 PRs',
    icon: 'branch',
    kind: 'core',
    evidence: [
      { text: 'Verify It: 46 merged pull requests', href: LINKS.verifyItPulls },
      { text: 'SecOps Desktop: branch protection, CodeQL, tests before deploy', href: LINKS.secopsRepo },
      { text: 'This page: one PR per section, deployed by GitHub Actions', href: LINKS.thisRepo },
    ],
  },
  {
    id: 'docs',
    need: 'Docs & clean code',
    badge: '1,000+ docs',
    icon: 'doc',
    kind: 'core',
    evidence: [
      { text: 'Verify It: README, architecture notes, contributor guide', href: LINKS.verifyItRepo },
      { text: 'Public docs for Sistema Pet and Rubble Tracker', href: LINKS.sistemaPetDocs },
      { text: 'IT internship: migrated 1,000+ documents, wrote system docs' },
    ],
  },
  {
    id: 'english',
    need: 'Excellent English',
    badge: 'C1',
    icon: 'speech',
    kind: 'core',
    evidence: [{ text: 'IELTS Academic 7.0' }, { text: 'English at work in international teams (Amazon, Aachen)' }],
  },
  {
    id: 'video',
    need: 'Video in the frontend',
    badge: '50K subs',
    icon: 'camera',
    kind: 'bonus',
    evidence: [
      { text: 'Creator side: YouTube channel, 50,000+ subscribers by 15', href: '#video' },
      { text: 'Delivery side: the pipeline demo', href: '#pipeline' },
    ],
  },
  {
    id: 'auth0',
    need: 'Auth0',
    badge: '2FA built',
    icon: 'lock',
    kind: 'bonus',
    status: 'not-yet',
    evidence: [
      { text: '2FA and role-based access in Sistema Pet', href: LINKS.sistemaPetDocs },
      { text: 'Adding accounts and 2FA to Verify It', href: LINKS.verifyIt },
      { text: 'Supabase sign-in + Row Level Security in SecOps Desktop', href: LINKS.secopsRepo },
    ],
  },
  {
    id: 'svelte',
    need: 'Svelte',
    badge: 'Started',
    icon: 'code',
    kind: 'bonus',
    status: 'not-yet',
    evidence: [
      { text: 'Started after applying for this role: went through the introduction' },
      { text: 'HTML, CSS and JS/TS in one file: familiar coming from React' },
    ],
  },
  {
    id: 'no-ai',
    need: 'Working without AI',
    badge: 'Open about it',
    icon: 'spark',
    kind: 'bonus',
    status: 'not-yet',
    evidence: [{ text: 'My projects were built with AI coding tools, and I say so', href: '#ai' }],
  },
]
