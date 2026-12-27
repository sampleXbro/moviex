import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { before, after, test } from 'node:test'
import next from 'next'
import { chromium } from 'playwright'

process.env.TMDB_API_KEY = ''
process.env.TMDB_READ_TOKEN = ''
const app = next({ dev: false })
const server = createServer(app.getRequestHandler())
let base
before(async () => {
  await app.prepare()
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  )
  base = 'http://127.0.0.1:' + server.address().port
})
after(async () => {
  server.closeAllConnections()
  server.close()
  await app.close()
})

test('landing page redirects to a populated, server-rendered catalog', async () => {
  const response = await fetch(base)
  assert.equal(response.status, 200)
  assert.equal(response.url, base + '/movies/popular/1')
  assert.match(await response.text(), /href="\/movies\/27205"/)
  for (const path of [
    '/movies/top-rated/2',
    '/movies/27205',
    '/favorite',
    '/sign-in',
  ]) {
    const page = await fetch(base + path)
    assert.equal(page.status, 200, path)
  }
})

test('bad page numbers and missing movies do not cause server errors', async () => {
  for (const path of [
    '/movies/popular/0',
    '/movies/top-rated/501',
    '/movies/none',
    '/movies/99999999',
  ]) {
    const page = await fetch(base + path)
    assert.equal(page.status, 404, path)
  }
})

test('search validates inputs, responds with matching results and blocks writes', async () => {
  const data = await (await fetch(base + '/api/search?q=Inception')).json()
  assert.equal(data.source, 'collection')
  assert.deepEqual(
    data.movies.map((m) => m.id),
    [27205],
  )
  for (const query of ['', '?q=%20', '?q=film&page=1.5', '?q=a&q=b']) {
    assert.equal((await fetch(base + '/api/search' + query)).status, 400)
  }
  assert.equal(
    (await fetch(base + '/api/search', { method: 'POST' })).status,
    405,
  )
})

test('account data stays private and forged callbacks fail', async () => {
  const status = await fetch(base + '/api/auth/status')
  assert.match(status.headers.get('cache-control'), /no-store/)
  assert.deepEqual(await status.json(), { configured: false, signedIn: false })
  const callback = await fetch(
    base + '/api/auth/callback?request_token=forged',
    { redirect: 'manual' },
  )
  assert.equal(callback.status, 303)
  assert.equal(callback.headers.get('location'), '/sign-in?error=denied')
  assert.equal(
    (
      await fetch(base + '/api/auth/start', {
        method: 'POST',
        headers: { origin: 'https://example.org' },
      })
    ).status,
    403,
  )
  assert.equal((await fetch(base + '/api/favorites')).status, 401)
})

test('both sitemaps describe only the available fallback pages', async () => {
  for (const category of ['popular', 'top-rated']) {
    const result = await fetch(base + '/api/sitemap-' + category)
    assert.match(result.headers.get('content-type'), /application\/xml/)
    const xml = await result.text()
    assert.equal(xml.match(/<loc>/g).length, 2)
    assert.ok(xml.includes('/movies/' + category + '/2</loc>'))
  }
})

test('detail pages expose related movie links without unverified player controls', async () => {
  const response = await fetch(base + '/movies/693134')
  const html = await response.text()
  const related = html.match(
    /<section[^>]*class="similar"[^>]*>([\s\S]*?)<\/section>/,
  )?.[1]
  assert.ok(related)
  assert.match(related, /Похожие фильмы/)
  const links = Array.from(related.matchAll(/href="\/movies\/(\d+)"/g), (m) =>
    Number(m[1]),
  )
  assert.ok(links.includes(438631))
  assert.ok(!links.includes(693134))
  assert.equal(links.length, new Set(links).size)
  assert.doesNotMatch(html, /<iframe|class="video"/)
  assert.equal((await fetch(base + '/movies/' + links[0])).status, 200)
})

test('related movies keep one favorites toggle bound to the displayed film', async (t) => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ baseURL: base })
  page.setDefaultTimeout(8000)
  // Keep the test independent of external poster and video services.
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  )
  const toggle = page.locator('.detail button[aria-pressed]')
  async function checkMovie(title, saved) {
    await page
      .getByRole('heading', { level: 1, name: title, exact: true })
      .waitFor()
    assert.equal(await toggle.count(), 1, title)
    await page.locator('.detail button[aria-pressed]:enabled').waitFor()
    assert.equal(await toggle.getAttribute('aria-pressed'), String(saved))
  }

  await page.goto('/movies/693134')
  await checkMovie('Дюна: Часть вторая', false)
  await toggle.click()
  await checkMovie('Дюна: Часть вторая', true)

  await page.locator('.similar a[href="/movies/438631"]').click()
  await checkMovie('Дюна', false)
  await page.locator('.similar a[href="/movies/693134"]').click()
  await checkMovie('Дюна: Часть вторая', true)
  await page.goBack()
  await checkMovie('Дюна', false)
  await page.goForward()
  await checkMovie('Дюна: Часть вторая', true)
  await toggle.click()
  await checkMovie('Дюна: Часть вторая', false)
})
