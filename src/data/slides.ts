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
  link?: { label: string; href: string }
}

export const slides: SlideData[] = [
  {
    id: 'animation',
    eyebrow: 'Web animation',
    title: "You've been watching it",
    stats: [
      { value: 'GSAP', label: 'scroll, timelines, counters' },
      { value: 'Three.js', label: 'the ball and the globe' },
    ],
    shots: [
      {
        file: 'secops-landing.webp',
        alt: 'SecOps Desktop home page with an animated dotted globe and a live alert feed',
        url: 'thuanykamers.github.io/secops-desktop',
      },
    ],
  },
  {
    id: 'frontends',
    eyebrow: 'Complex, fast frontends',
    title: 'A whole desktop in the browser',
    stats: [
      { value: '~30', label: 'terminal commands' },
      { value: '5', label: 'languages' },
      { value: '3', label: 'operating systems' },
    ],
    shots: [
      {
        file: 'secops-desktop.webp',
        alt: 'SecOps Desktop: a simulated Windows desktop with the Training Hub window open',
        url: 'thuanykamers.github.io/secops-desktop',
      },
    ],
    link: { label: 'Open SecOps Desktop', href: 'https://thuanykamers.github.io/secops-desktop/' },
  },
  {
    id: 'ux',
    eyebrow: 'UX research & design',
    title: 'We asked real buyers',
    stats: [
      { value: '15', label: 'people surveyed' },
      { value: '80%', label: 'had faced a scam attempt' },
      { value: '3rd', label: 'place at Startup Weekend, in 54 h' },
    ],
    shots: [
      {
        file: 'verify-it-survey.webp',
        alt: 'Verify It: charts with the Startup Weekend survey results',
        url: 'thuanykamers.github.io/verify-it',
      },
      { file: 'verify-it-app.webp', alt: 'Verify It: the form to list a vehicle' },
    ],
    link: { label: 'Open Verify It', href: 'https://thuanykamers.github.io/verify-it/' },
  },
  {
    id: 'git',
    eyebrow: 'Git, PRs, CI/CD & docs',
    title: 'Every change through a PR',
    stats: [
      { value: '46', label: 'merged pull requests on Verify It' },
      { value: '1,000+', label: 'documents migrated in my IT internship' },
    ],
    shots: [
      {
        file: 'github-prs.webp',
        alt: 'GitHub: the list of merged pull requests in the Verify It repository',
        url: 'github.com/ThuanyKamers/verify-it/pulls',
      },
    ],
    link: { label: 'See the pull requests', href: 'https://github.com/ThuanyKamers/verify-it/pulls?q=is%3Apr+is%3Amerged' },
  },
  {
    id: 'video',
    eyebrow: 'Video in the frontend',
    title: 'I grew up making videos',
    stats: [
      { value: '50K', label: 'YouTube subscribers by age 15' },
      { value: '2.4M', label: 'YouTube channel views' },
      { value: '34.6K', label: 'TikTok followers' },
    ],
    shots: [
      { file: 'youtube-channel.webp', alt: 'My YouTube channel header', url: 'youtube.com/@AnnyPaladium' },
      { file: 'tiktok-profile.webp', alt: 'My TikTok profile: 34.6 thousand followers, 423.5 thousand likes' },
    ],
  },
  {
    id: 'dev-videos',
    eyebrow: 'Video · today',
    title: 'Now I film my tech journey',
    stats: [
      { value: '6,679', label: 'views on my top Instagram dev video' },
      { value: '4,685', label: 'views on my top TikTok dev video' },
      { value: '2,856', label: 'views on the Startup Weekend video' },
    ],
    shots: [{ file: 'dev-videos.webp', alt: 'Four of my tech videos with their view counts: 4,685, 2,314, 1,975 and 1,407' }],
  },
  {
    id: 'auth',
    eyebrow: 'Auth0 · nice to have',
    title: 'Sign-in, built by hand',
    stats: [
      { value: 'OAuth', label: 'GitHub sign-in on SecOps Desktop: the standard Auth0 is built on' },
      { value: '2FA', label: 'in the Sistema Pet time-tracking system' },
      { value: 'RLS', label: 'database rules: players only touch their own data' },
    ],
    shots: [
      {
        file: 'secops-auth.webp',
        alt: 'SecOps Desktop sign-in: GitHub, email link or guest',
        url: 'thuanykamers.github.io/secops-desktop',
      },
      { file: 'secops-signin.webp', alt: 'SecOps Desktop lock screen with my profile, ready to sign in' },
    ],
  },
  {
    id: 'english',
    eyebrow: 'Excellent English',
    title: 'English, every day',
    stats: [
      { value: 'C1', label: 'IELTS Academic 7.0' },
      { value: 'Daily', label: 'working language in international teams' },
    ],
  },
  {
    id: 'bonus',
    eyebrow: 'Svelte · nice to have',
    title: 'Already on it',
    stats: [{ value: 'Svelte', label: 'started after applying: went through the introduction' }],
  },
]
