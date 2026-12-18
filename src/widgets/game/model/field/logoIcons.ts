// Import icons by name, and this file only from the lazy chunk: the first load must not carry them.
import {
  siClaude,
  siDocker,
  siFirebase,
  siGitlab,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siReact,
  siRedux,
  siSentry,
  siSocketdotio,
  siStripe,
  siTypescript,
  siVite,
  type SimpleIcon,
} from 'simple-icons'

import type { Technology } from './tech'

export const logoIcons: Record<Technology, SimpleIcon> = {
  TypeScript: siTypescript,
  React: siReact,
  'Next.js': siNextdotjs,
  'Node.js': siNodedotjs,
  NestJS: siNestjs,
  PostgreSQL: siPostgresql,
  Redux: siRedux,
  Vite: siVite,
  Docker: siDocker,
  Firebase: siFirebase,
  'Socket.io': siSocketdotio,
  Stripe: siStripe,
  Claude: siClaude,
  Sentry: siSentry,
  GitLab: siGitlab,
}
