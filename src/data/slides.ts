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
        file: 'secops-landing.webp',
        width: 1568,
        height: 782,
        alt: 'SecOps Desktop home page with an animated dotted globe and a live alert feed',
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
        file: 'secops-desktop.webp',
        width: 1568,
        height: 736,
        alt: 'SecOps Desktop: a simulated Windows desktop with the Training Hub window open',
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
        file: 'verify-it-survey.webp',
        width: 840,
        height: 446,
        alt: 'Verify It: charts with the Startup Weekend survey results',
        url: 'thuanykamers.github.io/verify-it',
      },
      { file: 'verify-it-app.webp',
        width: 1568,
        height: 736, alt: 'Verify It: the form to list a vehicle' },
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
        file: 'github-prs.webp',
        width: 1040,
        height: 646,
        alt: 'GitHub: the list of merged pull requests in the Verify It repository',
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
      { value: '50K', label: 'YouTube subscribers by age 15' },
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
    shots: [
      {
        file: 'youtube-stats.webp',
        width: 906,
        height: 340,
        maxWidth: 620,
        alt: 'My YouTube channel stats: joined December 2012, 48.8 thousand subscribers, 70 videos, 2,414,384 views',
        url: 'youtube.com/@AnnyPaladium',
      },
    ],
  },
  {
    id: 'auth',
    eyebrow: 'Auth0 · nice to have',
    title: 'Sign-In, Built by Hand',
    stats: [
      { value: 'OAuth', label: 'GitHub sign-in on SecOps Desktop: the standard Auth0 is built on' },
      { value: 'Roles', label: 'buyer and seller accounts in Verify It; 2FA in Sistema Pet' },
      { value: 'RLS', label: 'database rules: players only touch their own data' },
    ],
    shots: [
      {
        file: 'secops-auth.webp',
        width: 771,
        height: 637,
        alt: 'SecOps Desktop sign-in: GitHub, email link or guest',
        url: 'thuanykamers.github.io/secops-desktop',
      },
      {
        file: 'verify-it-login.webp',
        width: 425,
        height: 658,
        alt: 'Verify It sign-in, with separate buyer and seller accounts',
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
  },
  {
    id: 'bonus',
    eyebrow: 'Svelte · nice to have',
    title: 'Already On It',
    stats: [{ value: 'Svelte', label: 'started after applying: went through the introduction' }],
  },
]
