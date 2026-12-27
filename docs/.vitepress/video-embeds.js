/**
 * Players for the fallback of `::youtube[ID]` and `:youtube[ID]` in the playground preview.
 * Nothing may be requested from YouTube before the visitor clicks, so there is no thumbnail.
 */
const VIDEO_ID = /^[\w-]{11}$/

/** The video ID of a fallback element, or null when it holds anything else. */
export function youtubeId(element) {
  if (element.children.length) return null
  // Smart typography has turned the hyphen runs of an ID into dashes.
  const id = element.textContent.trim().replaceAll('\u2014', '---').replaceAll('\u2013', '--')
  return VIDEO_ID.test(id) ? id : null
}

export function youtubeUrl(id) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`
}

function player(document, id, title) {
  const frame = document.createElement('iframe')
  frame.className = 'video-frame'
  frame.title = title || 'YouTube video'
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'
  frame.allowFullscreen = true
  // YouTube refuses to play an embed that sends no referrer.
  frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
  frame.src = youtubeUrl(id)
  return frame
}

function playButton(document, title) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'video-play'
  const icon = document.createElement('span')
  icon.className = 'video-icon'
  icon.setAttribute('aria-hidden', 'true')
  const label = document.createElement('span')
  label.className = 'video-title'
  label.textContent = title ? `Play video: ${title}` : 'Play video'
  const note = document.createElement('span')
  note.className = 'video-note'
  note.textContent = 'Loads from YouTube when you click'
  button.append(icon, label, note)
  return button
}

/** Puts a play button into each YouTube fallback below `root`; the element and its attributes stay. */
export function wireYoutubeEmbeds(root) {
  for (const element of root.querySelectorAll('div.ext-youtube, span.ext-youtube')) {
    const id = youtubeId(element)
    if (!id) continue
    const document = element.ownerDocument
    const title = element.getAttribute('title')?.trim() ?? ''
    const width = element.getAttribute('width') ?? ''
    if (/^[1-9]\d{0,3}$/.test(width)) element.style.maxWidth = `${width}px`
    const button = playButton(document, title)
    button.addEventListener('click', () => {
      const frame = player(document, id, title)
      element.replaceChildren(frame)
      frame.focus()
    })
    element.classList.add('video-embed')
    element.replaceChildren(button)
  }
}
