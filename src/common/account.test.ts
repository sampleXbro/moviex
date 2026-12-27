import test from 'node:test'
import assert from 'node:assert/strict'
import { cookie, approved, originMatches, session } from './api/account.ts'

test('only exchanges the token issued for this browser', () => {
  assert.equal(approved(undefined, undefined), false)
  assert.equal(approved('issued', ['issued']), false)
  assert.equal(approved('issued', 'other'), false)
  assert.equal(approved('issued', 'issued'), true)
})

test('only a same-origin form can change account data', () => {
  assert.equal(originMatches('https://moviex.example', 'moviex.example'), true)
  for (const value of [
    undefined,
    'https://evil.example',
    'https://moviex.example.evil',
    'null',
  ])
    assert.equal(originMatches(value, 'moviex.example'), false)
})

test('cookies stay private and malformed session values are ignored', () => {
  const value = cookie('session', 'abc', 300)
  assert.match(value, /HttpOnly/)
  assert.match(value, /SameSite=Lax/)
  assert.equal(session('../bad'), null)
  assert.equal(session('a'.repeat(40)), 'a'.repeat(40))
})
