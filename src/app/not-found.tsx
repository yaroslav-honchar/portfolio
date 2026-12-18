import type { Metadata } from 'next'

import { profile } from '@/content'
import { IconSprite } from '@/ui/Icon'
import { NotFound } from '@/widgets/notFound'

export const metadata: Metadata = { title: `404 — ${profile.name}` }

const NotFoundPage = () => {
  return (
    <>
      <IconSprite />
      <main>
        <NotFound />
      </main>
    </>
  )
}

export default NotFoundPage
