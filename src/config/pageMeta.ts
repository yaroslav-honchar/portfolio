import type { Metadata } from 'next'

import type { Profile } from '@/content'

export const pageMeta = ({ name, title, location }: Pick<Profile, 'name' | 'title' | 'location'>) => {
  const pageTitle = `${name} — ${title}`
  const description = `Interactive pixel portfolio of ${name}, ${title} based in ${location}.`

  return {
    title: pageTitle,
    description,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', url: '/', title: pageTitle, description },
    twitter: { card: 'summary', title: pageTitle, description },
  } satisfies Metadata
}
