import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isShareFragment } from '../docs/.vitepress/share-link.js'
import { createDraftStore } from '../docs/.vitepress/playground-draft.js'

function setup() {
  const stored = new Map()
  const state = { links: 0, stored }
  const storage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) }
  state.store = createDraftStore({ storage: () => storage, dropLink: () => { state.links++ } })
  state.storage = storage
  return state
}

test('opening a share link keeps the saved draft', () => {
  const { store, ...state } = setup()
  store.write('Draft A', false)
  store.linkOpened('Link B')
  store.write('Link B', true)
  assert.deepEqual(store.read(), { source: 'Draft A', shared: false })
  assert.equal(state.links, 0)
  assert.ok(!store.savesNow('Link B'))
  assert.ok(store.savesNow('Edited C'))
})

test('an edit of a shared document becomes the draft and drops the link', () => {
  const state = setup()
  state.store.linkOpened('Link B')
  state.store.write('Edited C', true)
  assert.deepEqual(state.store.read(), { source: 'Edited C', shared: true })
  assert.equal(state.links, 1)
  assert.ok(!state.store.savesNow('Edited D'))
  // Undoing back to the shared text is one more edit of the draft.
  state.store.write('Link B', true)
  assert.equal(state.store.read().source, 'Link B')
  assert.equal(state.links, 1)
})

test('a copied link stays in the address bar until the document changes', () => {
  const state = setup()
  state.store.linkCopied('Mine')
  state.store.write('Mine', false)
  assert.deepEqual([state.store.read().source, state.links], ['Mine', 0])
  state.store.write('Mine, edited', false)
  assert.deepEqual([state.store.read().source, state.links], ['Mine, edited', 1])
})

test('the link stays where the draft cannot be stored', () => {
  const state = setup()
  state.storage.setItem = () => { throw new Error('full') }
  state.store.linkOpened('Link B')
  assert.ok(state.store.savesNow('Edited C'))
  state.store.write('Edited C', true)
  assert.equal(state.links, 0)
  assert.ok(!state.store.savesNow('Edited D'))
  state.storage.setItem = (key, value) => state.stored.set(key, value)
  state.store.write('Edited D', true)
  assert.deepEqual([state.store.read().source, state.links], ['Edited D', 1])
  const blocked = createDraftStore({ storage: () => { throw new Error('blocked') }, dropLink: () => assert.fail('dropped') })
  blocked.write('x', false)
  blocked.clear()
  assert.equal(blocked.read(), null)
})

test('a link copied after a failed save does not hold the edit back', () => {
  const state = setup()
  const { setItem } = state.storage
  state.store.linkOpened('Link B')
  state.storage.setItem = () => { throw new Error('full') }
  state.store.write('Too long', true)
  state.storage.setItem = setItem
  state.store.linkCopied('Short')
  state.store.write('Short', true)
  assert.deepEqual([state.store.read().source, state.links], ['Short', 0])
  // Copying the document that was opened is no edit.
  state.store.linkOpened('Link C')
  state.store.linkCopied('Link C')
  state.store.write('Link C', true)
  assert.equal(state.store.read().source, 'Short')
})

test('a malformed draft reads as none, and an unknown origin reads as shared', () => {
  const { store, stored } = setup()
  for (const [text, draft] of [['{', null], ['null', null], ['{"source":1}', null], ['{"source":"x"}', { source: 'x', shared: true }]]) {
    stored.set('carve-playground-draft', text)
    assert.deepEqual(store.read(), draft)
  }
})

test('a share fragment is found wherever its key stands', () => {
  for (const hash of ['#s=x', '#p=x', '#other=1&p=x']) assert.ok(isShareFragment(hash))
  for (const hash of ['', '#', '#tabs', '#steps=2']) assert.ok(!isShareFragment(hash))
})
