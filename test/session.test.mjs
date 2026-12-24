/**
 * Unit tests for session renewal.  Run:  node --test test/session.test.mjs
 *
 * Time is moved by back-dating the row rather than by mocking the clock, so what
 * runs here is exactly what runs in production.
 */
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'vh-session-'))
process.env.DATA_DIR = dir
process.env.ADMIN_PASSWORD = 'TestPass123'
const { q, db } = await import('../server/lib/db.js')
const auth = await import('../server/lib/auth.js')
after(() => { db.close(); rmSync(dir, { recursive: true, force: true }) })

const HOUR = 3600_000
const user = auth.createUser('sam', 'samspass1')
const row = token => q.get('SELECT exp, born FROM sessions WHERE token = ?', token)
const age = (token, ms) => q.run('UPDATE sessions SET exp = exp - ?, born = born - ? WHERE token = ?', ms, ms, token)
const visit = token => auth.identify({ headers: { authorization: `Bearer ${token}` } })
const hoursLeft = token => (row(token).exp - Date.now()) / HOUR

test('a session in daily use never outgrows session_hours', () => {
  const token = auth.openSession(user.id)
  for (let i = 0; i < 12; i++) {
    age(token, (hoursLeft(token) / 2 + 0.5) * HOUR)          // past halfway, so this visit renews
    assert.ok(visit(token), `visit ${i} should still be signed in`)
    assert.ok(Math.abs(hoursLeft(token) - 12) < 0.01, `renewal ${i} left ${hoursLeft(token).toFixed(1)}h, not 12h`)
  }
})

test('"keep me signed in" renews with its own, longer window', () => {
  const token = auth.openSession(user.id, true)
  age(token, 20 * 24 * HOUR)
  assert.ok(visit(token))
  assert.ok(Math.abs(hoursLeft(token) - 30 * 24) < 0.01)
})

test('an idle session expires', () => {
  const token = auth.openSession(user.id)
  age(token, 12.1 * HOUR)
  assert.equal(visit(token), null)
})

test('renewal stops at session_max_days', () => {
  const token = auth.openSession(user.id, true)
  q.run('UPDATE sessions SET born = ?, exp = ? WHERE token = ?', Date.now() - 85 * 24 * HOUR, Date.now() + 1 * HOUR, token)
  assert.ok(visit(token))
  assert.ok(Math.abs(hoursLeft(token) - 5 * 24) < 0.01, 'capped at 90 days from first sign-in')
})
