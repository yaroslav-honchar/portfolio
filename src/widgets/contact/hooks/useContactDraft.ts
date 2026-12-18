import { useState, useSyncExternalStore } from 'react'

import type { ContactMessage } from '@/contracts/contact.schema'

import { emptyContactValues } from '../model/contactForm'
import { readDraft } from '../model/draft'

const subscribeToNothing = () => () => {}

export const useContactDraft = () => {
  // Read once: `useSyncExternalStore` needs the same object from every call.
  const [readOnce] = useState(() => {
    let kept: ContactMessage | undefined

    return () => (kept ??= readDraft())
  })

  return useSyncExternalStore(subscribeToNothing, readOnce, () => emptyContactValues)
}
