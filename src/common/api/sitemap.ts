import type { NextApiHandler } from 'next'
import { catalog } from '../catalog'
import type { Category } from '../types'

export function sitemap(category: Category): NextApiHandler {
  return async (_req, res) => {
    const domain =
      process.env.VERCEL_PROJECT_PRODUCTION_URL || 'moviex-black-six.vercel.app'
    const { pages } = await catalog(category, 1)
    const urls = Array.from(
      { length: pages },
      (_, i) =>
        '<url><loc>https://' +
        domain +
        '/movies/' +
        category +
        '/' +
        (i + 1) +
        '</loc></url>',
    )
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, s-maxage=3600')
    res.send(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        urls.join('') +
        '</urlset>',
    )
  }
}
