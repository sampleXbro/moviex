// Server only. No raw upstream body, request URL or credential in error responses.
export function configured(): boolean {
  return Boolean(
    process.env.TMDB_API_KEY?.trim() || process.env.TMDB_READ_TOKEN?.trim(),
  )
}

export class TmdbError extends Error {
  readonly status: number
  constructor(status: number) {
    super('TMDB ' + status)
    this.status = status
  }
}

export async function tmdb<T>(
  path: string,
  params: Record<string, string> = {},
  body?: Record<string, unknown>,
  method = body ? 'POST' : 'GET',
): Promise<T> {
  const url = new URL('https://api.themoviedb.org/3/' + path)
  url.search = new URLSearchParams(params).toString()
  const headers = new Headers({ Accept: 'application/json' })
  const token = process.env.TMDB_READ_TOKEN?.trim()
  const key = process.env.TMDB_API_KEY?.trim()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  else if (key) url.searchParams.set('api_key', key)
  else throw new TmdbError(503)
  if (body) headers.set('Content-Type', 'application/json')
  try {
    const response = await fetch(url, {
      headers,
      method,
      body: JSON.stringify(body),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(5500),
    })
    if (!response.ok) throw new TmdbError(response.status)
    return await response.json()
  } catch (error) {
    if (error instanceof TmdbError) throw error
    throw new TmdbError(502)
  }
}
