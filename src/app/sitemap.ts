import type { MetadataRoute } from 'next'

import { getSiteUrl } from '@/config/site'

const sitemap = (): MetadataRoute.Sitemap => [{ url: `${getSiteUrl()}/` }]

export default sitemap
