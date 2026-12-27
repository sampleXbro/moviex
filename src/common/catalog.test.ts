import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog, movie, search, pageNumber } from './catalog.ts'
import { tmdb } from './tmdb.ts'

test('accepts only canonical catalog pages within TMDB limits', () => {
  for (const invalid of [
    '0',
    '00',
    '01',
    '-1',
    '1e2',
    '1.2',
    '501',
    '',
    ['1'],
    undefined,
  ])
    assert.equal(pageNumber(invalid), null)
  assert.equal(pageNumber('500'), 500)
})

test('no key needed to browse, sort, search and open each film', async () => {
  delete process.env.TMDB_API_KEY
  delete process.env.TMDB_READ_TOKEN
  const popular = await catalog('popular', 1)
  assert.equal(popular.source, 'collection')
  assert.ok(popular.pages >= 2)
  const ids = new Set<number>()
  for (let p = 1; p <= popular.pages; p++) {
    for (const entry of (await catalog('popular', p)).movies) {
      assert(!ids.has(entry.id))
      ids.add(entry.id)
      assert.deepEqual((await movie(entry.id))?.film, entry)
    }
  }
  assert.equal((await catalog('popular', popular.pages + 1)).movies.length, 0)
  assert.equal(await movie(99999999), null)
  const top = (await catalog('top-rated', 1)).movies
  assert.deepEqual(
    top,
    [...top].sort((a, b) => b.rating - a.rating),
  )
  for (const query of ['InCePtIoN', '  начало '])
    assert.equal((await search(query, 1)).movies[0].id, 27205)
  assert.deepEqual((await search('qwertynothing', 1)).movies, [])
})

test('live requests encode queries, cap pagination and keep keys server-side', async (t) => {
  process.env.TMDB_API_KEY = 'test-key'
  const spy = t.mock.method(globalThis, 'fetch', async (input: URL) => {
    const url = new URL(input)
    assert.equal(url.origin, 'https://api.themoviedb.org')
    assert.equal(url.searchParams.get('query'), 'A & B #1')
    assert.equal(url.searchParams.get('api_key'), 'test-key')
    return Response.json({
      page: 1,
      total_pages: 10000,
      results: [
        { id: 42, title: 'Example', poster_path: null, genre_ids: [35] },
      ],
    })
  })
  const results = await search('A & B #1', 1)
  assert.equal(spy.mock.callCount(), 1)
  assert.equal(results.source, 'tmdb')
  assert.equal(results.pages, 500)
  assert.equal(results.movies[0].poster, null)
  assert.equal(results.movies[0].genres[0], 'Комедия')
  assert(!JSON.stringify(results).includes('test-key'))
})

test('upstream errors use the collection without masking real 404s or leaking credentials', async (t) => {
  process.env.TMDB_API_KEY = 'test-key'
  let status = 401
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('private debug output', { status }),
  )
  for (status of [401, 429, 503]) {
    assert.equal((await catalog('popular', 1)).source, 'collection')
    assert.equal((await movie(27205))?.film.title, 'Начало')
    await assert.rejects(tmdb('movie/1'), { message: 'TMDB ' + status })
  }
  status = 404
  assert.equal(await movie(27205), null)
  delete process.env.TMDB_API_KEY
})
