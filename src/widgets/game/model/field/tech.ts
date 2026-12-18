export const technologies = [
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'NestJS',
  'PostgreSQL',
  'Redux',
  'Vite',
  'Docker',
  'Firebase',
  'Socket.io',
  'Stripe',
  'Claude',
  'Sentry',
  'GitLab',
] as const

export type Technology = (typeof technologies)[number]

export type CvMention = { kind: 'skill'; tag: string } | { kind: 'profile-title' }

const skill = (tag: string): CvMention => ({ kind: 'skill', tag })

export const technologyInCv: Record<Technology, CvMention> = {
  TypeScript: { kind: 'profile-title' },
  React: skill('React.js'),
  'Next.js': skill('Next.js (SSR / SSG / ISR)'),
  'Node.js': skill('Node.js'),
  NestJS: skill('NestJS'),
  PostgreSQL: skill('PostgreSQL'),
  Redux: skill('Redux Toolkit'),
  Vite: skill('Vite'),
  Docker: skill('Docker'),
  Firebase: skill('Firebase'),
  'Socket.io': skill('Socket.io'),
  Stripe: skill('Payments (Solidgate, PayPal, Google Pay, Stripe)'),
  Claude: skill('Claude Code (agents, skills, hooks, MCP)'),
  Sentry: skill('Sentry'),
  GitLab: skill('GitLab CI'),
}
