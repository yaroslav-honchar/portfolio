import type { Profile, SkillGroup } from '@/content'

type PersonFacts = Pick<Profile, 'name' | 'title' | 'location' | 'github' | 'linkedin'>

export const personJsonLd = ({ name, title, location, github, linkedin }: PersonFacts, skillGroups: SkillGroup[], siteUrl: string) => {
  const [addressLocality, ...countryParts] = location.split(', ')
  const addressCountry = countryParts.join(', ')

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: title,
    url: new URL('/', siteUrl).href,
    sameAs: [github, linkedin],
    address: { '@type': 'PostalAddress', addressLocality, ...(addressCountry && { addressCountry }) },
    knowsAbout: [...new Set(skillGroups.flatMap(({ skills }) => skills))],
  }
}

// `<` as `\u003c`: no string in the data can close the script tag (Next's JSON-LD guide).
export const serializeJsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c')
