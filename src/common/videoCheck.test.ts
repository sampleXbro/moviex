import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canEmbed,
  checkCue,
  rememberFailure,
  recentlyFailed,
} from './videoCheck.ts'

const key = 'YoHD9XEInc0'
const oembed = {
  type: 'video',
  provider_name: 'YouTube',
  html:
    '<iframe src="https://www.youtube.com/embed/' +
    key +
    '?feature=oembed"></iframe>',
}

test('show only matching YouTube embeds, never HTML errors, private or missing videos', async (t) => {
  let response = Response.json(oembed)
  const fetch = t.mock.method(globalThis, 'fetch', async () => response)
  const { signal } = new AbortController()
  assert.equal(await canEmbed('bad/id', signal), false)
  assert.equal(fetch.mock.callCount(), 0)
  assert.equal(await canEmbed(key, signal), true)
  for (response of [
    new Response('private', { status: 401 }),
    new Response(null, { status: 404 }),
    new Response('sign in'),
    Response.json(null),
    Response.json({ ...oembed, type: 'link' }),
    Response.json({
      ...oembed,
      html: oembed.html.replace(key, '0'.repeat(11)),
    }),
    Response.json({
      ...oembed,
      html: oembed.html.replace('youtube.com', 'other.test'),
    }),
  ]) {
    assert.equal(await canEmbed(key, signal), false)
  }
})

test('require a cue for the requested ID and a positive duration, and clear the timer', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  let current = 'wrong'
  let seconds = 0
  const player = {
    getDuration: () => seconds,
    getVideoUrl: () => 'https://www.youtube.com/watch?v=' + current,
    getPlayerState: () => 5,
    cueVideoById: (id: string) => assert.equal(id, key),
  }
  const check = checkCue(player, key, new AbortController().signal)
  let finished = false
  void check.result.then(() => {
    finished = true
  })
  t.mock.timers.tick(250)
  seconds = 80
  t.mock.timers.tick(250)
  await Promise.resolve()
  assert.equal(finished, false)
  current = key
  t.mock.timers.tick(500)
  assert.equal(await check.result, 80)
})

test('player errors, blocked loads and page changes reject the current video', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  const player = {
    getDuration: () => 60,
    getPlayerState: () => -1,
    getVideoUrl: () => '',
    cueVideoById: () => {},
  }
  const abort = new AbortController()
  const failed = checkCue(player, key, abort.signal)
  failed.fail()
  assert.equal(await failed.result, null)
  const stalled = checkCue(player, key, abort.signal)
  t.mock.timers.tick(10000)
  assert.equal(await stalled.result, null)
  const interrupted = checkCue(player, key, abort.signal)
  abort.abort()
  assert.equal(await interrupted.result, null)
})

test('a late rejection suppresses repeat attempts temporarily in the same tab', async (t) => {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      setItem: (name: string, value: string) => store.set(name, value),
      getItem: (name: string) => store.get(name) ?? null,
    },
  })
  t.after(() => Reflect.deleteProperty(globalThis, 'sessionStorage'))
  t.mock.timers.enable({ apis: ['Date'], now: 10000000 })
  assert.equal(recentlyFailed(key), false)
  rememberFailure(key)
  assert.equal(recentlyFailed(key), true)
  assert.equal(recentlyFailed('another-id1'), false)
  t.mock.timers.tick(5 * 60 * 1000)
  assert.equal(recentlyFailed(key), false)
})
