import type { NextApiRequest, NextApiResponse } from 'next'
import { configured, tmdb } from '../../../common/tmdb'
import {
  approved,
  cookie,
  originMatches,
  session,
} from '../../../common/api/account'

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<void> {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  const { action, request_token } = req.query
  const sid = session(req.cookies.moviex_session)
  if (action === 'status' && req.method === 'GET') {
    return void res.json({
      configured: configured(),
      signedIn: Boolean(sid && configured()),
    })
  }
  if (action === 'callback' && req.method === 'GET') {
    const clear = cookie('request', '', 0)
    res.setHeader('Set-Cookie', clear)
    if (
      !approved(req.cookies.moviex_request, request_token) ||
      req.query.approved === 'false'
    )
      return void res.redirect(303, '/sign-in?error=denied')
    try {
      const result = await tmdb<{ session_id: string }>(
        'authentication/session/new',
        {},
        { request_token },
      )
      const id = session(result.session_id)
      if (!id) throw new Error()
      res.setHeader('Set-Cookie', [clear, cookie('session', id, 30 * 86400)])
      return void res.redirect(303, '/favorite')
    } catch {
      return void res.redirect(303, '/sign-in?error=unavailable')
    }
  }
  if (
    req.method !== 'POST' ||
    !originMatches(req.headers.origin, req.headers.host)
  )
    return void res.status(403).end()
  if (action === 'logout') {
    res.setHeader('Set-Cookie', cookie('session', '', 0))
    if (sid)
      await tmdb(
        'authentication/session',
        {},
        { session_id: sid },
        'DELETE',
      ).catch(() => undefined)
    return void res.redirect(303, '/sign-in')
  }
  if (action !== 'start' || !configured()) return void res.status(404).end()
  try {
    const { request_token: token } = await tmdb<{ request_token: string }>(
      'authentication/token/new',
    )
    const target = new URL(
      'https://www.themoviedb.org/authenticate/' + encodeURIComponent(token),
    )
    target.searchParams.set(
      'redirect_to',
      req.headers.origin + '/api/auth/callback',
    )
    res.setHeader('Set-Cookie', cookie('request', token, 900))
    return void res.redirect(303, target.href)
  } catch {
    return void res.redirect(303, '/sign-in?error=unavailable')
  }
}
