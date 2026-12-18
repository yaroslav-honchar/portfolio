const localSiteUrl = 'http://localhost:3000'

export const resolveSiteUrl = (env: Record<string, string | undefined>) => {
  const domain = env.SITE_DOMAIN

  if (!domain) {
    if (env.VERCEL_ENV === 'production') throw new Error('SITE_DOMAIN is not set: a production build needs the site domain, e.g. www.example.com')

    return env.VERCEL_URL ? `https://${env.VERCEL_URL}` : localSiteUrl
  }

  const url = URL.canParse(`https://${domain}`) ? new URL(`https://${domain}`) : undefined

  if (url?.hostname !== domain.toLowerCase() || domain.split('.').some((label) => !label)) {
    throw new Error(`SITE_DOMAIN must be a bare domain such as www.example.com, got "${domain}"`)
  }

  return url.origin
}

export const getSiteUrl = () => resolveSiteUrl(process.env)
