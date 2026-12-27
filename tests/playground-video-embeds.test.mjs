// The playground turns the YouTube fallback of the engine into a player that loads on click.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { render } from '@markup-carve/carve'
import { wireYoutubeEmbeds } from '../docs/.vitepress/video-embeds.js'

function preview(source) {
  const { document } = new JSDOM(`<main>${render(source)}</main>`).window
  const root = document.querySelector('main')
  wireYoutubeEmbeds(root)
  return root
}

test('a leaf line shows a play button and requests nothing from YouTube', () => {
  const root = preview('{#intro}\n::youtube[dQw4w9WgXcQ]{title="Never gonna give you up" width=480}\n')
  const embed = root.querySelector('div.ext-youtube')
  assert.equal(embed.id, 'intro')
  assert.equal(embed.style.maxWidth, '480px')
  assert.match(embed.querySelector('button').textContent, /^Play video: Never gonna give you up/)
  assert.equal(root.querySelector('iframe, img, link, script'), null)
})

test('the click loads the player from the domain without cookies', () => {
  const root = preview('::youtube[dQw4w9WgXcQ]{title="A title"}\n')
  root.querySelector('button').click()
  const frame = root.querySelector('div.ext-youtube > iframe')
  assert.equal(frame.src, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
  assert.equal(frame.title, 'A title')
  assert.equal(frame.getAttribute('referrerpolicy'), 'strict-origin-when-cross-origin')
  assert.equal(root.querySelector('button'), null)
})

test('an ID keeps its hyphens under smart typography', () => {
  for (const id of ['ABc-abc123Q', 'ABc--abc12Q', 'ABc---abc1Q', 'ABc----abcQ', 'A-----bcd-Q', '--abcdefghi', 'abcdefghi--']) {
    for (const source of [`::youtube[${id}]\n`, `See :youtube[${id}] first.\n`]) {
      const root = preview(source)
      root.querySelector('button').click()
      assert.equal(root.querySelector('iframe').src, `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`)
    }
  }
})

test('an inline embed gets a player inside its paragraph', () => {
  const root = preview('See :youtube[dQw4w9WgXcQ] first.\n')
  root.querySelector('p > span.ext-youtube > button').click()
  assert.equal(root.querySelector('iframe').title, 'YouTube video')
})

test('a second pass leaves a wired embed and a running player alone', () => {
  const root = preview('::youtube[dQw4w9WgXcQ]\n')
  const button = root.querySelector('button')
  wireYoutubeEmbeds(root)
  assert.equal(root.querySelector('button'), button)
  button.click()
  const frame = root.querySelector('iframe')
  wireYoutubeEmbeds(root)
  assert.equal(root.querySelector('iframe'), frame)
})

test('a label that is no video ID keeps the fallback', () => {
  for (const label of ['short', 'dQw4w9WgXcQ/../x', 'dQw4w9WgXcQ?x=1', '*dQw4w9WgXcQ*', 'https://youtu.be/dQw4w9WgXcQ']) {
    const source = `::youtube[${label}]\n`
    const root = preview(source)
    assert.equal(root.querySelector('button'), null, label)
    assert.equal(root.innerHTML, new JSDOM(`<main>${render(source)}</main>`).window.document.querySelector('main').innerHTML, label)
  }
})
