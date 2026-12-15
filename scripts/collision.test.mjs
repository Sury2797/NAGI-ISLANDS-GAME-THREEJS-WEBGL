import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveContacts } from '../src/game/collision.ts'

test('a head-on impact separates the car and reduces its speed without a navigation target', () => {
  const hit = resolveContacts(0, 0, 10, 0, 0, false, [[0, -2, 1]], [])
  assert.ok(hit.z > 0)
  assert.ok(hit.speed < 1)
  assert.equal(hit.impact, 10)
})
test('a side rail separates a car without slowing parallel motion', () => {
  const hit = resolveContacts(0, 0, 8, 0, 0, false, [], [[0.8, -4, 0.8, 4]])
  assert.ok(hit.x < 0)
  assert.equal(hit.speed, 8)
  assert.equal(hit.impact, 0)
})
test('a bike clears a narrow gap and ignores a zero-length rail', () => {
  const hit = resolveContacts(0, 0, 8, 0, 0, true, [[1, 0, 0.4]], [[0, 0, 0, 0]])
  assert.deepEqual(hit, { x: 0, z: 0, speed: 8, impact: 0 })
})
