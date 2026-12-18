import type { Metadata } from 'next'

import type { Profile } from '@/content'

export const pageMeta = ({ name, title, description }: Pick<Profile, 'name' | 'title' | 'description'>) => {
  const pageTitle = `${name} — ${title}`

  return {
    title: pageTitle,
    description,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', url: '/', title: pageTitle, description },
    twitter: { card: 'summary_large_image', title: pageTitle, description },
  } satisfies Metadata
}
