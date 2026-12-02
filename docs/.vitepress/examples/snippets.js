const FENCE = '```'

export const SNIPPETS = [
  {
    id: 'inline', label: 'Paragraphs and emphasis', source: [
      'A paragraph with /italic/, *bold text* and `inline code`.',
      'A soft line break keeps the paragraph going.',
      '',
      'Further marks: _underline_, ~strike~, =highlight=, H{,2,}O and x{^2^}.',
      '',
      'An [inline link](https://example.com) and an <https://example.com> autolink.',
    ],
  },
  {
    id: 'headings', label: 'Headings and sections', source: [
      '# Document title', '', '## A section', '', 'Text under the section.', '',
      '{#install .lead}', '### A heading with an id and a class', '',
      'A cross-reference points to </#install>.',
    ],
  },
  {
    id: 'lists', label: 'Lists and tasks', source: [
      '- apples', '- oranges', '  - clementines', '  - blood oranges', '',
      '. clone the repo', '. preview the result', '',
      '- [x] write the grammar', '- [ ] try an edit',
    ],
  },
  {
    id: 'tables', label: 'Tables', source: [
      '|= Fruit |={>} Price |={~} Stock |',
      '| Apple  | 1.20      | In        |',
      '| Banana | 0.50      | In        |',
      '| Pear   | 2.00      | Out       |',
      '^ Table #: column alignment and stock.',
    ],
  },
  {
    id: 'footnotes', label: 'Footnotes', source: [
      'A footnote explains a detail.[^why] A second one names a source.[^src]', '',
      '[^why]: Footnotes render after the document.', '',
      '[^src]: A definition may sit anywhere in the document.',
    ],
  },
  {
    id: 'math', label: 'Math', source: [
      'Inline math is written as $`e = mc^2`.', '',
      'Display math takes a line of its own:', '',
      '$$`\\int_0^1 x^2 \\, dx = \\frac{1}{3}`',
    ],
  },
  {
    id: 'admonitions', label: 'Admonitions', source: [
      '::: note "A note"', 'A callout is a container with an optional title.', ':::', '',
      '::: warning', 'Warnings and tips use the same fence.', ':::',
    ],
  },
  {
    id: 'code', label: 'Code fences', source: [
      `${FENCE}js`, "const greeting = 'Hello, Carve!'", 'console.log(greeting)', FENCE, '',
      'A title on a fence names the file:', '',
      `${FENCE}python "greet.py"`, 'def greet(name):', '    return f"Hello, {name}!"', FENCE,
    ],
  },
  {
    id: 'quotes', label: 'Quotes and descriptions', source: [
      '> A quote keeps its own paragraph.', '> Another line follows it.', '',
      ':: Carve', ': A markup language for documents and the web.',
      ':: 0.1', ': The version this playground renders.',
    ],
  },
  {
    id: 'attributes', label: 'Attributes and typography', source: [
      'A [styled span]{.brand #s1} carries a class and an id.', '',
      '{.lead}', 'A block attribute line styles the paragraph below it.', '',
      'Smart typography turns "quotes" -- dashes and dots... into real glyphs.',
    ],
  },
].map(snippet => ({ ...snippet, source: `${snippet.source.join('\n')}\n` }))
