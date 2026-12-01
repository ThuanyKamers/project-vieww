/*
 * One full-screen section per point of the job ad: a short title,
 * big numbers and real screenshots. Built to be read on a shared screen
 * in a video call, so there is very little text.
 */

export interface Stat {
  value: string
  label: string
}

export interface Shot {
  /** File in public/shots/ */
  file: string
  alt: string
  /** Real pixel size, so the browser reserves the space before the image loads. */
  width: number
  height: number
  /** Cap the shown size (in px) for small screenshots so the text stays sharp. */
  maxWidth?: number
  /** Shown in the fake browser bar above the screenshot. */
  url?: string
  /** Optional screen recording (in public/shots/) that plays instead; `file` is its poster. */
  video?: string
  /** A narrow, portrait shot: sits small at the edge so it doesn't cover the main one. */
  tall?: boolean
}

export interface SlideData {
  id: string
  /** The point from the job ad this section answers. */
  eyebrow: string
  title: string
  stats: Stat[]
  /** First shot is in front; a second one sits behind it in 3D. */
  shots?: Shot[]
  /** Short chips under the numbers (tools, names). */
  tags?: string[]
  /** Heading shown above the chips. */
  tagsTitle?: string
  /** A full-width row of screenshots under the section, each with a name. */
  gallery?: { name: string; file: string; width: number; height: number }[]
  link?: { label: string; href: string }
  /** Shown in place of screenshots: spoken languages and their level. */
  languages?: { name: string; level: string }[]
  /** A slowly scrolling row of real text, under the section. */
  ticker?: { title: string; items: string[] }
}

export const slides: SlideData[] = [
  {
    id: 'animation',
    eyebrow: 'Web animation',
    title: 'You’ve Been Watching It',
    stats: [
      { value: 'GSAP', label: 'scroll, timelines, counters' },
      { value: 'Three.js', label: 'the ball and the globe' },
    ],
    shots: [
      {
        file: 'secops-landing-poster.webp',
        video: 'secops-landing.mp4',
        width: 1280,
        height: 638,
        alt: 'Screen recording of the SecOps Desktop home page: an animated dotted globe, a live alert feed and workstation cards reacting to the mouse',
        url: 'thuanykamers.github.io/secops-desktop',
      },
    ],
  },
  {
    id: 'frontends',
    eyebrow: 'Complex, fast frontends',
    title: 'A Whole Desktop in the Browser',
    stats: [
      { value: '~30', label: 'terminal commands' },
      { value: '5', label: 'languages' },
      { value: '3', label: 'operating systems' },
    ],
    shots: [
      {
        file: 'secops-desktop-poster.webp',
        video: 'secops-desktop.mp4',
        width: 1280,
        height: 638,
        alt: 'Screen recording of SecOps Desktop, sped up: opening, moving and switching between app windows (Training Hub, a SIEM, a firewall, a feedback form) on a simulated workstation',
        url: 'thuanykamers.github.io/secops-desktop',
      },
    ],
    link: { label: 'Open SecOps Desktop', href: 'https://thuanykamers.github.io/secops-desktop/' },
  },
  {
    id: 'ux',
    eyebrow: 'UX research & design',
    title: 'We Asked Real Buyers',
    stats: [
      { value: '15', label: 'people surveyed' },
      { value: '80%', label: 'had faced a scam attempt' },
      { value: '3rd', label: 'place at Startup Weekend, in 54\u00a0h' },
    ],
    shots: [
      {
        file: 'verify-it-survey-poster.webp',
        video: 'verify-it-survey.mp4',
        width: 1280,
        height: 880,
        alt: 'Screen recording scrolling the Verify It "How it works" page: the steps, the problem in numbers and the Startup Weekend survey charts',
        url: 'thuanykamers.github.io/verify-it',
      },
    ],
    link: { label: 'Open Verify It', href: 'https://thuanykamers.github.io/verify-it/' },
  },
  {
    id: 'git',
    eyebrow: 'Git, PRs, CI/CD & docs',
    title: 'Every Change Through a PR',
    stats: [
      { value: '46', label: 'merged pull requests on Verify It' },
      { value: '1,000+', label: 'documents migrated in my IT internship' },
    ],
    shots: [
      {
        file: 'github-prs-poster.webp',
        video: 'github-prs.mp4',
        width: 1280,
        height: 1064,
        alt: 'Screen recording scrolling through the 46 merged pull requests in the Verify It repository on GitHub',
        url: 'github.com/ThuanyKamers/verify-it/pulls',
      },
    ],
    link: { label: 'See the Pull Requests', href: 'https://github.com/ThuanyKamers/verify-it/pulls?q=is%3Apr+is%3Amerged' },
  },
  {
    id: 'video',
    eyebrow: 'Video in the frontend',
    title: 'I Know Video',
    stats: [
      { value: '11', label: 'my age when I started making videos and websites, just for fun' },
      { value: '7', label: 'video and image tools, all self-taught' },
    ],
    // Ordered by relevance to live video: streaming first, then editing.
    gallery: [
      { name: 'OBS Studio', file: 'tool-obs.webp', width: 834, height: 469 },
      { name: 'XSplit', file: 'tool-xsplit.webp', width: 710, height: 631 },
      { name: 'DaVinci Resolve', file: 'tool-davinci.webp', width: 810, height: 454 },
      { name: 'Sony Vegas', file: 'tool-vegas.webp', width: 386, height: 200 },
      { name: 'Photoshop', file: 'tool-photoshop.webp', width: 724, height: 407 },
      { name: 'Camtasia', file: 'tool-camtasia.webp', width: 848, height: 504 },
      { name: 'Movie Maker', file: 'tool-moviemaker.webp', width: 432, height: 230 },
    ],
    tagsTitle: 'Also self-taught',
    tags: ['Mobile editing apps'],
  },
  {
    id: 'auth',
    eyebrow: 'Auth0 · nice to have',
    title: 'Sign-In, Built by Hand',
    stats: [
      { value: 'OAuth', label: 'GitHub sign-in on SecOps Desktop: the standard Auth0 is built on' },
      { value: 'Roles', label: 'buyer and seller accounts and a 2FA demo in Verify It; 2FA in Sistema Pet' },
      { value: 'RLS', label: 'database rules: players only touch their own data' },
    ],
    shots: [
      {
        file: 'secops-auth-poster.webp',
        video: 'secops-auth.mp4',
        width: 1280,
        height: 638,
        alt: 'Screen recording of the SecOps Desktop lock screen: signing in with GitHub, then the desktop opens',
        url: 'thuanykamers.github.io/secops-desktop',
      },
      {
        file: 'verify-it-signup-poster.webp',
        video: 'verify-it-signup.mp4',
        width: 440,
        height: 800,
        tall: true,
        alt: 'Screen recording of creating a Verify It account: choosing buyer, filling in the form and ticking the 2FA option (a demo where any 6-digit code works)',
      },
    ],
  },
  {
    id: 'english',
    eyebrow: 'Excellent English',
    title: 'English, Every Day',
    stats: [
      { value: 'C1', label: 'IELTS Academic 7.0' },
      { value: 'Daily', label: 'working language in international teams' },
    ],
    languages: [
      { name: 'Portuguese', level: 'Native' },
      { name: 'English', level: 'C1' },
      { name: 'Spanish', level: 'B1' },
      { name: 'German', level: 'Course planned for 2027' },
    ],
    // Real pull request titles from the Verify It repository.
    ticker: {
      title: 'Pull requests I wrote, in English',
      items: [
        'Add architecture notes',
        'Add a contributor guide',
        'Translate the README to English',
        'Prepare the repository for public review: README, roadmap, env example',
        'Database schema (Postgres) + ER diagram, ready for a hosted DB',
        'Add tests for the browser state store',
        'Add tests for the login role and the document checklist',
        'Let a seller publish one vehicle in several places at once',
        'Seller account review + draft listings that publish only after approval',
      ],
    },
  },
  {
    id: 'bonus',
    eyebrow: 'Svelte · nice to have',
    title: 'Already On It',
    stats: [{ value: 'Svelte', label: 'started after applying: went through the introduction' }],
  },
]
