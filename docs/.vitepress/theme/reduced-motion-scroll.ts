/*
 * Instant scrolling for readers who prefer reduced motion.
 *
 * VitePress 1.x animates the scroll when a reader clicks a heading's anchor
 * link (`window.scrollTo({ behavior: 'smooth' })` in its router) and does not
 * check `prefers-reduced-motion`. Its reduced-motion stylesheet rule sets
 * `scroll-behavior: auto`, but that does not reach a scroll that asks for
 * `smooth` in script, and Chromium and WebKit animate it whatever the reader's
 * setting. Firefox makes it instant on its own.
 *
 * This wraps `window.scrollTo` so a smooth scroll becomes an instant one when
 * the reader has "Reduce motion" on. The preference is read at each call, so a
 * reader who changes the setting does not need to reload.
 */

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

type ScrollWindow = Pick<Window, 'scrollTo' | 'matchMedia'>

export function installInstantScrollForReducedMotion(win: ScrollWindow): void {
  const scrollTo = win.scrollTo.bind(win) as (...args: unknown[]) => void
  win.scrollTo = ((...args: unknown[]) => {
    const options = args[0] as ScrollToOptions | null | undefined
    if (
      typeof options === 'object' &&
      options !== null &&
      options.behavior === 'smooth' &&
      win.matchMedia(REDUCED_MOTION).matches
    ) {
      scrollTo({ ...options, behavior: 'instant' })
      return
    }
    scrollTo(...args)
  }) as Window['scrollTo']
}
