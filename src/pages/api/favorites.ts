import type { NextApiRequest, NextApiResponse } from 'next'
import { tmdb, TmdbError } from '../../common/tmdb'
import { asResults, pageNumber, type TmdbPage } from '../../common/catalog'
import { cookie, originMatches, session } from '../../common/api/account'

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> {
  res.setHeader('Cache-Control', 'private, no-store')
  const session_id = session(req.cookies.moviex_session)
  if (!session_id) return void res.status(401).end()
  if (req.method !== 'GET' && req.method !== 'POST')
    return void res.status(405).end()
  const write = req.method === 'POST'
  if (write && !originMatches(req.headers.origin, req.headers.host))
    return void res.status(403).end()
  const page = pageNumber(req.query.page ?? '1')
  const id = pageNumber(req.query.id, 2147483647)
  if (
    !page ||
    (req.query.id !== undefined && !id) ||
    (write && (!id || typeof req.body?.favorite !== 'boolean'))
  )
    return void res.status(400).end()
  try {
    if (id && !write) {
      const result = await tmdb<{ favorite: boolean }>(
        'movie/' + id + '/account_states',
        { session_id },
      )
      return void res.json({ favorite: result.favorite })
    }
    const account = await tmdb<{ id: number }>('account', { session_id })
    const path = 'account/' + account.id + '/favorite'
    if (write) {
      await tmdb(
        path,
        { session_id },
        { media_type: 'movie', media_id: id, favorite: req.body.favorite },
      )
      return void res.status(204).end()
    }
    const data = await tmdb<TmdbPage>(path + '/movies', {
      session_id,
      page: String(page),
      language: 'ru-RU',
      sort_by: 'created_at.desc',
    })
    return void res.json(asResults(data, page))
  } catch (error) {
    if (error instanceof TmdbError && error.status === 401) {
      res.setHeader('Set-Cookie', cookie('session', '', 0))
      return void res.status(401).end()
    }
    return void res.status(502).end()
  }
}
