import type { CaseSlug } from '@/content'

import { reportHeroEvent } from '@/lib/heroEvents'

export const caseFocusProps = (slug: CaseSlug) => {
  return { onPointerEnter: () => reportHeroEvent({ kind: 'case-focus', slug }) }
}
