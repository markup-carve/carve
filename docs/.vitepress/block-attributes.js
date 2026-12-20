// Carries a rendered block's attributes onto the element that replaces it, so a
// fence's `{#id .class key=value}` survives client-side highlighting.
export function keepBlockAttributes(from, to) {
  for (const name of from.getAttributeNames()) {
    const value = from.getAttribute(name)
    if (name === 'class') {
      for (const cls of value.split(/\s+/).filter(Boolean)) to.classList.add(cls)
    } else if (name === 'style') {
      const own = to.getAttribute('style')
      to.setAttribute('style', own ? `${own};${value}` : value)
    } else if (!to.hasAttribute(name)) {
      to.setAttribute(name, value)
    }
  }
}
