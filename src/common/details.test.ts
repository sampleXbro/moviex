import assert from 'node:assert/strict'
import test from 'node:test'
import { movie } from './catalog.ts'

test('one detail request includes independent related films and ordered YouTube candidates', async (t) => {
  process.env.TMDB_API_KEY = 'test-key'
  t.after(() => {
    delete process.env.TMDB_API_KEY
  })
  const video = {
    site: 'YouTube',
    type: 'Trailer',
    key: 'aBc1234-_Xy',
    name: 'Trailer',
  }
  const other = {
    id: 326,
    title: 'Other',
    genre_ids: [35],
    poster_path: '/poster.jpg',
  }
  const fetch = t.mock.method(globalThis, 'fetch', async (input: URL) => {
    assert.equal(input.pathname, '/3/movie/42')
    assert.equal(
      input.searchParams.get('append_to_response'),
      'videos,similar,recommendations',
    )
    return Response.json({
      id: 42,
      title: 'Film',
      genres: [{ name: 'Драма' }],
      videos: {
        results: [
          { ...video, type: 'Clip', key: '22222222222', name: 'Clip' },
          { ...video, site: 'Vimeo', key: '33333333333' },
          video,
          video,
          null,
          { ...video, key: '../invalid!' },
          { ...video, key: '44444444444', iso_639_1: 'ru', name: 'Трейлер' },
        ],
      },
      similar: {
        results: [
          { ...other, id: 42 },
          { ...other, adult: true, id: 22 },
          null,
          { ...other, id: -2 },
          { ...other, title: ' ', id: 1 },
          other,
          other,
        ],
      },
      recommendations: {
        results: [other, { ...other, id: 67, title: 'Recommendation' }],
      },
    })
  })
  const data = await movie(42)
  assert.ok(data)
  assert.equal(fetch.mock.callCount(), 1)
  assert.deepEqual(
    data.similar.map((m) => m.id),
    [326, 67],
  )
  assert.equal(data.similar[0].genres[0], 'Комедия')
  assert.ok(!('similar' in data.film))
  assert.deepEqual(
    data.film.videos.map((v) => v.key),
    ['44444444444', 'aBc1234-_Xy', '22222222222'],
  )
})

test('fallback suggestions share genres, exclude the current film and rank stronger matches first', async () => {
  delete process.env.TMDB_API_KEY
  delete process.env.TMDB_READ_TOKEN
  const details = await movie(693134)
  assert.ok(details)
  assert.ok(details.similar.length > 0 && details.similar.length <= 10)
  assert.equal(
    new Set(details.similar.map((m) => m.id)).size,
    details.similar.length,
  )
  assert.ok(details.similar.some((m) => m.id === 438631))
  let prev = Infinity
  for (const m of details.similar) {
    const shared = m.genres.filter((g) =>
      details.film.genres.includes(g),
    ).length
    assert.notEqual(m.id, details.film.id)
    assert(shared > 0 && shared <= prev)
    prev = shared
  }
})

test('invalid optional results do not break a movie with no related titles', async (t) => {
  process.env.TMDB_API_KEY = 'test-key'
  t.after(() => {
    delete process.env.TMDB_API_KEY
  })
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      id: 42,
      title: 'Example',
      similar: { results: {} },
      videos: { results: null },
    }),
  )
  const data = await movie(42)
  assert.deepEqual(data?.similar, [])
  assert.deepEqual(data?.film.videos, [])
})

test('stronger matches from recommendations outrank weak similarities with localized genre casing', async (t) => {
  process.env.TMDB_API_KEY = 'test-key'
  t.after(() => {
    delete process.env.TMDB_API_KEY
  })
  const matches = Array.from({ length: 12 }, (_, i) => ({
    id: i + 100,
    title: 'Other ' + i,
    genre_ids: [80],
  }))
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      id: 10,
      title: 'Example',
      genres: [
        { id: 80, name: 'криминал' },
        { id: 878, name: 'фантастика' },
        { id: 28, name: 'боевик' },
      ],
      similar: {
        results: [{ id: 3, title: 'Unrelated', genre_ids: [35] }, ...matches],
      },
      recommendations: {
        results: [
          { id: 25, title: 'Close', genre_ids: [878, 28] },
          { id: 26, title: 'Closest', genre_ids: [80, 878, 28] },
        ],
      },
    }),
  )
  const data = await movie(10)
  assert.deepEqual(
    data?.similar.map((m) => m.id),
    [26, 25, 100, 101, 102, 103, 104, 105, 106, 107],
  )
})
