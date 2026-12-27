import type { NextApiRequest, NextApiResponse } from 'next'
import { pageNumber, search } from '../../common/catalog'

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return void res.status(405).end()
  }
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const page = pageNumber(req.query.page ?? '1')
  if (!page || !q || q.length > 120) return void res.status(400).end()
  const data = await search(q, page)
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=60, stale-while-revalidate=120',
  )
  return void res.status(200).json(data)
}
