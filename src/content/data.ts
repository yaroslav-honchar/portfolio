import type { Case, CareerBreak, Employment, Language, Profile, SkillGroup, Study } from './types'

export const profile: Profile = {
  name: 'Yaroslav Honchar',
  title: 'TypeScript Engineer, AI Native',
  location: 'Warsaw, Poland',
  description:
    'TypeScript engineer in Warsaw building React and Next.js apps. Redesigned a payment flow (+13% conversion) and built AI code-review workflows.',
  about:
    'TypeScript engineer building web applications with React and Next.js. At OBRIO, I redesigned a payment flow that increased conversion among new users by about 13% in an A/B test and built AI workflows for code review; before that, I built a medical transcription app with the OpenAI API. Next, I’m looking forward to a full-stack TypeScript role with ownership of features across the UI, backend APIs and data layer.',
  email: 'yaroslav.honchar.1@gmail.com',
  github: 'https://github.com/yaroslav-honchar',
  linkedin: 'https://www.linkedin.com/in/yaroslav-honchar-04649020b/',
  cv: 'https://docs.google.com/document/d/10Oc36cUZWoulvfEnpWTEA2v33zHbJQvCXIlpz-y-EMk/export?format=pdf',
}

// Key order is the order the Case dialog walks with Next.
export const cases = {
  'payment-flow': {
    title: 'Payment flow',
    metric: '~13%',
    impact: '~13% higher payment conversion among new users',
    story: 'I redesigned how Apple Pay and Google Pay appeared in the offer flow and validated the change through an A/B test.',
  },
  'ai-note-taker': {
    title: 'AI note taker',
    metric: 'up to 15%',
    impact: 'Up to 15% less time preparing medical records',
    story: 'I built a React app and a browser extension for medical transcription with the OpenAI API and Firebase.',
  },
  localization: {
    title: 'Localization',
    metric: '27',
    impact: '27 locales shipped, including right-to-left layouts',
    story: 'I shipped localization across 27 locales, including right-to-left layouts for Arabic and Hebrew, refined the AI translation workflow and built automated checks for existing and new locales.',
  },
  performance: {
    title: 'Performance',
    metric: '20–25%',
    impact: '20–25% faster web app on emulated low-end devices',
    story: 'I refactored and memoized expensive selectors, optimized redundant startup requests, and tracked frame rates and React render counts to verify the improvement.',
  },
  'react-service': {
    title: 'React as a new service',
    impact: 'Established React development as a new service at Galaxy IT',
    story: 'I rebuilt an existing client’s Laravel Blade storefront in Next.js against an API prepared by the backend team, created reusable templates for later projects, and guided developers through stack selection, code reviews and architecture decisions.',
  },
  'shopify-auctions': {
    title: 'Shopify auctions',
    impact: 'Merchants run product auctions in their own stores',
    story: 'I built a Shopify auction app and a reusable JavaScript widget, packaged the widget as a UMD bundle and integrated it into the app.',
  },
} as const satisfies Record<string, Case>

export type CaseSlug = keyof typeof cases

// The Cases in Selected work and on the desk keys, in this order.
export const featuredCases = ['payment-flow', 'ai-note-taker', 'localization', 'performance'] as const satisfies readonly CaseSlug[]

export type FeaturedCaseSlug = (typeof featuredCases)[number]
export type EmploymentId = 'obrio' | 'web-systems-solutions' | 'galaxy-it'

export const career: (Employment<EmploymentId, CaseSlug> | CareerBreak)[] = [
  {
    kind: 'employment',
    id: 'obrio',
    company: 'OBRIO',
    product: 'Consumer astrology platform for live chats and voice calls with experts',
    workFormat: 'Hybrid',
    roles: [
      {
        title: 'Front-End Engineer',
        period: { from: '2025-07', to: '2026-11' },
        cases: ['payment-flow', 'localization', 'performance'],
        results: [
          'Increased payment conversion among new users by approximately 13% by redesigning how Apple Pay and Google Pay appeared in the offer flow. Validated the change through an A/B test.',
          'Reduced manual work during on-call alert investigations by creating locally run AI skills to analyze Grafana alerts and log findings. Used that history to refine alert rules. Also built AI workflows for code review.',
          'Unified A/B test analysis across web projects, iOS, and Android by integrating the web apps with a shared experimentation service in collaboration with the other frontend, mobile, and backend teams.',
          'Shipped localization across 27 locales, including right-to-left layouts for Arabic and Hebrew. Refined the AI translation workflow and built automated checks for existing and new locales.',
          'Improved web app performance by 20–25% in tests on emulated low-end devices by refactoring and memoizing expensive selectors and optimized redundant startup requests. Tracked frame rates and React render counts to verify the improvement.',
          'Owned the development and rollout of the in-house design system as part of the product redesign. Extended the shared component library, added RTL support, and migrated core user flows from MUI.',
          'Prepared and released a second brand for launch on the shared web platform by adapting theming, consent management, and Google sign-in, and migrating integrations to the new API gateway.',
        ],
      },
    ],
  },
  {
    kind: 'employment',
    id: 'web-systems-solutions',
    company: 'Web Systems Solutions',
    product: 'Web and mobile development for clients in e-commerce, healthcare, and streaming',
    workFormat: 'Remote',
    roles: [
      {
        title: 'Front-End Developer',
        period: { from: '2024-10', to: '2025-07' },
        cases: ['ai-note-taker', 'shopify-auctions'],
        results: [
          'Built a Shopify auction app and a reusable JavaScript widget in parallel. Packaged the widget as a UMD bundle and integrated it into the app so merchants could run product auctions in their own stores.',
          'Reduced load times by up to 30% by migrating a legacy e-commerce template from the Next.js Pages Router to the App Router, optimizing backend API requests, and implementing server-side rendering and static generation.',
          'Reduced medical record preparation time by up to 15% by building a React app and browser extension for medical transcription with the OpenAI API and Firebase.',
          'Built a streaming app for Android mobile devices and Android TV using React Native.',
        ],
      },
    ],
  },
  {
    kind: 'employment',
    id: 'galaxy-it',
    company: 'Galaxy IT',
    product: 'Custom web development for SaaS and e-commerce clients',
    workFormat: 'On-site',
    roles: [
      {
        title: 'Front-End Developer',
        period: { from: '2022-05', to: '2024-07' },
        cases: ['react-service'],
        results: [
          'Reduced development time on new projects by 15–25% by building a reusable JavaScript UI library with Rollup. The library was used across five or more projects.',
          'Sped up UI development on an Angular SaaS product by refactoring its design system and migrating components from Bootstrap to Tailwind CSS.',
          'Established React development as a new service at Galaxy IT by rebuilding an existing client’s Laravel Blade storefront in Next.js against an API prepared by the backend team. Created reusable templates for subsequent projects and guided developers through stack selection, code reviews, and architecture decisions.',
        ],
      },
    ],
  },
]

export const skillGroups: SkillGroup[] = [
  {
    name: 'Frontend',
    skills: ['TypeScript', 'React.js', 'Redux Toolkit', 'Redux-Saga', 'React Native', 'Next.js (SSR / SSG / ISR)', 'Vite', 'Feature-Sliced Design', 'Design systems', 'Storybook', 'AI-automated localization (with RTL)', 'WebSockets', 'Angular'],
  },
  { name: 'Backend & data', skills: ['Node.js', 'NestJS', 'TypeORM', 'Firebase', 'PostgreSQL', 'Socket.io'] },
  { name: 'Product', skills: ['Payments (Solidgate, PayPal, Google Pay, Stripe)', 'GrowthBook A/B testing', 'Amplitude', 'Twilio Voice'] },
  {
    name: 'AI',
    skills: ['Claude Code (agents, skills, hooks, MCP)', 'Multi-agent workflows', 'LLM evals', 'Tool calling', 'AI code review', 'OpenAI function calling with custom backend tools'],
  },
  { name: 'Quality & infra', skills: ['Playwright', 'Jest / Vitest', 'Sentry', 'OpenTelemetry', 'Grafana', 'GitLab CI', 'GitHub Actions', 'Docker'] },
]

export const education: Study[] = [
  { institution: 'Stfalcon Academy', programme: 'Front-End Development', period: { from: '2021-08', to: '2022-02' } },
  { institution: 'Khmelnytsky National University', programme: 'Bachelor of Commerce', period: { from: '2014-09', to: '2018-06' } },
]

export const languages: Language[] = [
  { language: 'English', level: 'B2' },
  { language: 'Ukrainian', level: 'Native' },
]
