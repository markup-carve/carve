// The documents of the editor JSON host corpus (carve#8044): the three loss shapes a host found, then deterministic
// variants around them. Each document is what a Tiptap editor's getJSON() gives: stock attribute defaults included,
// no `carve` attribute, since the editor made the content.

const text = (value, ...marks) => marks.length ? { type: 'text', text: value, marks } : { type: 'text', text: value }
const mark = (type, attrs) => attrs ? { type, attrs } : { type }
const p = (...content) => content.length ? { type: 'paragraph', content } : { type: 'paragraph' }
const doc = (...content) => ({ type: 'doc', content })
const cell = (type, ...content) => ({ type, attrs: { colspan: 1, rowspan: 1, colwidth: null }, content })
const row = (...cells) => ({ type: 'tableRow', content: cells })
const link = href => mark('link', { href, target: '_blank', rel: 'noopener noreferrer nofollow', class: null })

// A host's own nodes and marks, declared as all three bridges read them.
const hostMapping = {
  nodes: {
    placeholderToken: { as: 'span', class: 'placeholder', attributes: ['name'] },
    callout: { as: 'div', class: 'callout', attributes: ['tone'], content: true },
    pageBreak: { as: 'div', class: 'page-break' }
  },
  marks: {
    textStyle: { as: 'span', class: 'text-style', attributes: ['color'] },
    comment: { as: 'span', class: 'comment', attributes: ['thread'], ignoredAttributes: ['resolved'] }
  }
}

// ---- inline runs: the marks a host saves, alone, nested, at the edges, next to atoms ----

const B = mark('bold'), I = mark('italic'), U = mark('underline'), S = mark('strike'), C = mark('code')
const H = mark('highlight'), SUB = mark('subscript'), SUP = mark('superscript')
const plainMarks = { bold: B, italic: I, underline: U, strike: S, code: C, highlight: H, subscript: SUB, superscript: SUP, link: link('https://example.com/a') }
const hostMarks = { textStyle: mark('textStyle', { color: '#c00' }), comment: mark('comment', { thread: 't7', resolved: false }) }

/** Inline runs keyed by a short name. Mark order on a text node is the schema's, as ProseMirror keeps it. */
function inlineRuns() {
  const runs = {}
  for (const [name, m] of Object.entries(plainMarks)) {
    runs[`${name}-inner`] = [text('a '), text('word', m), text(' b')]
    runs[`${name}-whole`] = [text('whole run', m)]
    runs[`${name}-start`] = [text('lead', m), text(' tail')]
    runs[`${name}-end`] = [text('head '), text('last', m)]
  }
  // Tiptap's code mark excludes every other mark, so it never nests.
  // The second loss shape: an emphasis inside a strong, and the other way round, inside, at each edge and whole.
  const nest = { 'bold-italic': [B, I], 'italic-bold': [I, B], 'bold-highlight': [B, H], 'link-bold': [link('https://example.com/n'), B], 'bold-strike': [B, S], 'italic-underline': [I, U] }
  for (const [name, [outer, inner]] of Object.entries(nest)) {
    const both = [outer, inner]
    runs[`nest-${name}-inner`] = [text('a '), text('out ', outer), text('in', ...both), text(' out', outer), text(' b')]
    runs[`nest-${name}-start`] = [text('in', ...both), text(' out', outer), text(' b')]
    runs[`nest-${name}-end`] = [text('a '), text('out ', outer), text('in', ...both)]
    runs[`nest-${name}-whole`] = [text('all', ...both)]
    runs[`nest-${name}-punct`] = [text('a '), text('out, ', outer), text('in', ...both), text('!', outer), text(' b')]
  }
  runs['three-marks'] = [text('x '), text('bi', B, I), text('biu', B, I, U), text('b', B), text(' y')]
  runs['hard-break'] = [text('line one'), { type: 'hardBreak' }, text('line two')]
  runs['hard-break-marked'] = [text('one', B), { type: 'hardBreak', marks: [B] }, text('two', B)]
  runs.punctuation = [text('Stars * and slashes / and _ underscores ` ticks [brackets] {braces} | pipe')]
  runs.unicode = [text('Grüße, naïve café; 漢字 🙂 done')]
  runs['leading-space'] = [text(' starts with space', B)]
  runs['url-text'] = [text('see https://example.com/x?y=1&z=2 now')]
  for (const [name, m] of Object.entries(hostMarks)) {
    runs[`host-${name}`] = [text('note '), text('marked', m), text(' end')]
    runs[`host-${name}-bold`] = [text('note '), text('marked', m, B), text(' end')]
  }
  // The first loss shape: an atom the host maps, whose editor attributes carry what the reader sees.
  runs['host-atom'] = [text('Dear '), { type: 'placeholderToken', attrs: { name: 'first', label: 'First name' } }, text(', welcome.')]
  runs['host-atom-marked'] = [text('Dear '), { type: 'placeholderToken', attrs: { name: 'last', label: null } }, text(' and '), text('bold', B)]
  return runs
}

// ---- block containers each run is placed in ----

function containers() {
  const list = (type, attrs) => runs => ({ type, ...(attrs ? { attrs } : {}), content: [{ type: 'listItem', content: [p(...runs)] }, { type: 'listItem', content: [p(text('second item'))] }] })
  return {
    paragraph: runs => [p(...runs)],
    heading: runs => [{ type: 'heading', attrs: { level: 2 }, content: runs }],
    quote: runs => [{ type: 'blockquote', content: [p(...runs)] }],
    bullet: runs => [list('bulletList')(runs)],
    ordered: runs => [list('orderedList', { start: 3, type: null })(runs)],
    task: runs => [{ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [p(...runs)] }, { type: 'taskItem', attrs: { checked: false }, content: [p(text('open'))] }] }],
    // The third loss shape: a table without a header row must not gain one on the way back.
    'table-body': runs => [{ type: 'table', content: [row(cell('tableCell', p(...runs)), cell('tableCell', p(text('b')))), row(cell('tableCell', p(text('c'))), cell('tableCell', p(text('d'))))] }],
    'table-head': runs => [{ type: 'table', content: [row(cell('tableHeader', p(text('H1'))), cell('tableHeader', p(text('H2')))), row(cell('tableCell', p(...runs)), cell('tableCell', p(text('d'))))] }],
    callout: runs => [{ type: 'callout', attrs: { tone: 'warn' }, content: [p(...runs)] }],
    'quote-bullet': runs => [{ type: 'blockquote', content: [list('bulletList')(runs)] }],
    'nested-bullet': runs => [{ type: 'bulletList', content: [{ type: 'listItem', content: [p(text('outer')), list('bulletList')(runs)] }] }]
  }
}

/** Whole documents: block shapes beyond one run, and the seeds as a host saved them. */
function documents() {
  const out = {}
  const headerless = (rows, cols) => ({ type: 'table', content: Array.from({ length: rows }, (_, r) => row(...Array.from({ length: cols }, (_, c) => cell('tableCell', p(text(`r${r}c${c}`)))))) })
  out['seed-mapping-drops-text'] = doc(p(text('Hello '), { type: 'placeholderToken', attrs: { name: 'customer', label: 'Customer' } }, text('!')), { type: 'callout', attrs: { tone: 'info' }, content: [p(text('Callout text that must survive.'))] })
  out['seed-strong-emphasis'] = doc(p(text('Report: '), text('total is ', B), text('final', B, I), text(' now', B)), p(text('in', B, I), text(' and out', B)))
  out['seed-headerless-table'] = doc(headerless(2, 2))
  for (const [r, c] of [[1, 1], [1, 3], [3, 1], [3, 3], [4, 2]]) out[`table-body-${r}x${c}`] = doc(headerless(r, c))
  out['table-header-column'] = doc({ type: 'table', content: [row(cell('tableHeader', p(text('k1'))), cell('tableCell', p(text('v1')))), row(cell('tableHeader', p(text('k2'))), cell('tableCell', p(text('v2'))))] })
  out['table-header-two-rows'] = doc({ type: 'table', content: [row(cell('tableHeader', p(text('A'))), cell('tableHeader', p(text('B')))), row(cell('tableHeader', p(text('a'))), cell('tableHeader', p(text('b')))), row(cell('tableCell', p(text('1'))), cell('tableCell', p(text('2'))))] })
  out['table-colwidth'] = doc({ type: 'table', content: [row({ type: 'tableCell', attrs: { colspan: 1, rowspan: 1, colwidth: [120] }, content: [p(text('wide'))] }, cell('tableCell', p(text('x'))))] })
  out['table-empty-cell'] = doc({ type: 'table', content: [row(cell('tableHeader', p(text('H'))), cell('tableHeader', p(text('I')))), row(cell('tableCell', p()), cell('tableCell', p(text('y'))))] })
  out['table-colspan'] = doc({ type: 'table', content: [row(cell('tableHeader', p(text('A'))), cell('tableHeader', p(text('B')))), row({ type: 'tableCell', attrs: { colspan: 2, rowspan: 1, colwidth: null }, content: [p(text('both'))] })] })
  out['code-block'] = doc({ type: 'codeBlock', attrs: { language: 'js' }, content: [text('const a = 1;\nconsole.log(a)')] })
  out['code-block-plain'] = doc({ type: 'codeBlock', attrs: { language: null }, content: [text('plain *not bold*')] })
  out['rule-between'] = doc(p(text('above')), { type: 'horizontalRule' }, p(text('below')))
  out.image = doc(p(text('pic '), { type: 'image', attrs: { src: 'https://example.com/i.png', alt: 'An image', title: null } }))
  out['image-alone'] = doc(p({ type: 'image', attrs: { src: 'https://example.com/k.png', alt: 'Alone', title: null } }), p(text('after')))
  out['image-title'] = doc(p({ type: 'image', attrs: { src: 'https://example.com/j.png', alt: 'alt', title: 'Title' } }))
  out['headings-1-6'] = doc(...[1, 2, 3, 4, 5, 6].map(level => ({ type: 'heading', attrs: { level }, content: [text(`Level ${level}`)] })))
  out['nested-lists'] = doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p(text('outer')), { type: 'orderedList', attrs: { start: 1, type: null }, content: [{ type: 'listItem', content: [p(text('inner'), text(' bold', B))] }] }] }] })
  out['quote-in-list'] = doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p(text('item')), { type: 'blockquote', content: [p(text('quoted'))] }] }] })
  out['list-two-paragraphs'] = doc({ type: 'orderedList', attrs: { start: 1, type: null }, content: [{ type: 'listItem', content: [p(text('first')), p(text('second para'))] }] })
  out['page-break'] = doc(p(text('page one')), { type: 'pageBreak' }, p(text('page two')))
  out['callout-nested'] = doc({ type: 'callout', attrs: { tone: 'tip' }, content: [p(text('lead')), { type: 'bulletList', content: [{ type: 'listItem', content: [p(text('point', B))] }] }] })
  out['paragraph-align'] = doc({ type: 'paragraph', attrs: { textAlign: 'center' }, content: [text('centered')] })
  out['heading-id'] = doc({ type: 'heading', attrs: { level: 1, id: 'intro' }, content: [text('Intro')] })
  out['link-class'] = doc(p(text('go', mark('link', { href: 'https://example.com/c', target: null, rel: null, class: 'btn' }))))
  out['link-mailto'] = doc(p(text('mail', link('mailto:a@example.com'))))
  // Loaded editor content carries identity and depth. Keep separate equal host spans, source nesting that
  // differs from schema rank, and edits to only part of a marked run.
  const loaded = (type, attrs, id, depth) => mark(type, { ...attrs, carve: { $id: id, $depth: depth } })
  out['host-adjacent-identity'] = doc(p(
    text('a', loaded('textStyle', { color: 'red' }, 1, 0)),
    text('b', loaded('textStyle', { color: 'red' }, 2, 0))))
  out['host-reversed-depth'] = doc(p(text('x',
    loaded('comment', { thread: '1' }, 1, 0),
    loaded('textStyle', { color: 'red' }, 2, 1))))
  out['link-partial-href-edit'] = doc(p(
    text('a', loaded('link', { href: 'https://a.example' }, 1, 0)),
    text('b', loaded('link', { href: 'https://b.example' }, 1, 0))))
  out['host-partial-color-edit'] = doc(p(
    text('a', loaded('textStyle', { color: 'red' }, 1, 0)),
    text('b', loaded('textStyle', { color: 'blue' }, 1, 0))))
  out['task-only'] = doc({ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [p(text('todo'))] }] })
  out['many-paragraphs'] = doc(...Array.from({ length: 12 }, (_, i) => p(text(`Paragraph ${i + 1} `), text('with emphasis', i % 2 ? B : I))))
  return out
}

// An edit can invalidate a loaded block role. Pin the reloaded document too when the
// source normalizes the edited value or wraps a top-level image in a paragraph (#8301).
function mediaEdits() {
  const cases = []
  const image = alt => ({ type: 'image', attrs: { src: '/u', alt } })
  const media = (role, atom) => ({ ...p(atom), attrs: { carve: { role } } })
  const add = (name, block, reload) => cases.push({
    id: 'media/' + name, doc: doc(block), ...(reload ? { reload: doc(reload) } : {})
  })
  const wrapped = image('a\nb')
  const paragraph = media('image', wrapped)
  add('standalone', paragraph)
  add('block-image', wrapped, p(wrapped))
  add('quote', { type: 'blockquote', content: [paragraph] })
  add('item', { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph] }] })
  const inline = atom => p(text('x '), atom, text(' y'))
  add('inline', inline(image('a \r\n\t\nb')), inline(wrapped))
  const figure = atom => ({ type: 'carveCaptioned', content: [
    media('image', atom), { type: 'carveCaption', content: [p(text('C'))] }
  ] })
  const table = atom => ({ type: 'table', content: [
    row(cell('tableHeader', p(text('h')))), row(cell('tableCell', p(atom)))
  ] })
  add('caption', figure(wrapped), figure(image('a b')))
  add('cell', table(wrapped), table(image('a b')))
  add('display-math', media('math', { type: 'carveMath', attrs: { value: 'a\nb', display: true } }))
  return cases
}

export function generate() {
  const cases = []
  const add = (id, d, mapping) => cases.push(mapping ? { id, doc: d, mapping } : { id, doc: d })
  for (const [id, d] of Object.entries(documents())) add(`doc/${id}`, d, hostMapping)
  cases.push(...mediaEdits())
  const runs = inlineRuns()
  for (const [where, build] of Object.entries(containers())) {
    for (const [name, content] of Object.entries(runs)) {
      add(`run/${where}/${name}`, doc(...build(structuredClone(content))), hostMapping)
    }
  }
  return cases
}
