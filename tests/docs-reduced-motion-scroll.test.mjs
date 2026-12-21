/*
 * Reduced motion and the docs site's animated scrolls.
 *
 * VitePress 1.x calls `window.scrollTo({ behavior: 'smooth' })` when a reader
 * clicks a heading's anchor link, and does not ask whether the reader has
 * "Reduce motion" on. Chromium and WebKit animate that scroll regardless of
 * the setting. These check that the docs theme makes such a scroll instant
 * for those readers, that it asks at the time of each scroll, not once at
 * load, and that it leaves every other scroll as it was.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'

import { installInstantScrollForReducedMotion } from '../docs/.vitepress/theme/reduced-motion-scroll.ts'

function fakeWindow({ reduce }) {
  const win = {
    reduce,
    calls: [],
    queries: [],
    scrollTo(...args) {
      assert.equal(this, win, 'the native scrollTo keeps its window')
      win.calls.push(args)
    },
    matchMedia(query) {
      win.queries.push(query)
      return { matches: win.reduce }
    },
  }
  return win
}

test('a smooth scroll is instant for a reader who prefers reduced motion', () => {
  const win = fakeWindow({ reduce: true })
  installInstantScrollForReducedMotion(win)
  win.scrollTo({ left: 0, top: 857, behavior: 'smooth' })
  assert.deepEqual(win.calls, [[{ left: 0, top: 857, behavior: 'instant' }]])
  assert.deepEqual(win.queries, ['(prefers-reduced-motion: reduce)'])
})

test('a smooth scroll stays smooth for a reader with no such preference', () => {
  const win = fakeWindow({ reduce: false })
  installInstantScrollForReducedMotion(win)
  win.scrollTo({ left: 0, top: 857, behavior: 'smooth' })
  assert.deepEqual(win.calls, [[{ left: 0, top: 857, behavior: 'smooth' }]])
})

test('the preference is read at each scroll, not once at install', () => {
  const win = fakeWindow({ reduce: false })
  installInstantScrollForReducedMotion(win)
  win.reduce = true
  win.scrollTo({ top: 10, behavior: 'smooth' })
  win.reduce = false
  win.scrollTo({ top: 20, behavior: 'smooth' })
  assert.deepEqual(win.calls, [[{ top: 10, behavior: 'instant' }], [{ top: 20, behavior: 'smooth' }]])
})

test('the caller\'s options object is not changed', () => {
  const win = fakeWindow({ reduce: true })
  installInstantScrollForReducedMotion(win)
  const options = { top: 10, behavior: 'smooth' }
  win.scrollTo(options)
  assert.equal(options.behavior, 'smooth')
})

test('scrolls that do not ask for an animation pass through untouched', () => {
  const win = fakeWindow({ reduce: true })
  installInstantScrollForReducedMotion(win)
  win.scrollTo(0, 120)
  win.scrollTo({ top: 5 })
  win.scrollTo({ top: 6, behavior: 'auto' })
  win.scrollTo()
  assert.deepEqual(win.calls, [[0, 120], [{ top: 5 }], [{ top: 6, behavior: 'auto' }], []])
  assert.deepEqual(win.queries, [], 'the preference is only read for a smooth scroll')
})
