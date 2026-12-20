// Playground highlighting replaces a fence's <pre>; the fence attributes must survive.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keepBlockAttributes } from '../docs/.vitepress/block-attributes.js'

function element(attributes) {
  const attrs = new Map(Object.entries(attributes))
  return {
    attrs,
    getAttributeNames: () => [...attrs.keys()],
    getAttribute: (name) => attrs.get(name) ?? null,
    hasAttribute: (name) => attrs.has(name),
    setAttribute: (name, value) => attrs.set(name, value),
    classList: {
      *[Symbol.iterator]() { yield* (attrs.get('class') ?? '').split(' ').filter(Boolean) },
      add: (cls) => {
        const list = (attrs.get('class') ?? '').split(/\s+/).filter(Boolean)
        if (!list.includes(cls)) attrs.set('class', [...list, cls].join(' '))
      },
    },
  }
}

test('a highlighted fence keeps its id, classes and attributes', () => {
  const pre = element({ id: 'sample', class: 'x y', 'data-source-line': '6', 'data-k': 'v', style: 'max-height:4em' })
  const shiki = element({ class: 'shiki github-light', style: 'background-color:#fff', tabindex: '0' })
  keepBlockAttributes(pre, shiki)
  assert.deepEqual(Object.fromEntries(shiki.attrs), {
    class: 'shiki github-light x y',
    style: 'background-color:#fff;max-height:4em',
    tabindex: '0',
    id: 'sample',
    'data-source-line': '6',
    'data-k': 'v',
  })
})

test('the highlighter keeps its own value when both carry an attribute', () => {
  const shiki = element({ tabindex: '0' })
  keepBlockAttributes(element({ tabindex: '-1' }), shiki)
  assert.equal(shiki.attrs.get('tabindex'), '0')
})
