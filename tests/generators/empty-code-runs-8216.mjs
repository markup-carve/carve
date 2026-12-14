// Deterministic supplied-tree variants for C2-W-011 and C2-W-112.
// Each row is a JSON object with a seed and an AST; writers supply the result.
let state = 8216
const next = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0)

for (let seed = 0; seed < 1000; seed++) {
  const count = 3 + next() % 6
  const nodes = []
  if (seed % 7 === 0) nodes.push({ type: 'text', value: '' })
  for (let at = 0; at < count; at++) {
    const value = next() % 5 === 0 ? 'a' : ''
    const key = next() % 4
    const attrs = key === 0 ? {} : { attrs: { classes: [key === 2 ? 'd' : 'c'] } }
    nodes.push({ type: 'code', value, ...attrs })
    if (at + 1 < count && next() % 9 === 0) nodes.push({ type: 'text', value: '' })
  }
  const paragraph = { type: 'paragraph', children: nodes }
  const heading = { type: 'heading', level: 2, children: nodes }
  const block = seed % 4 === 0 ? { type: 'block_quote', children: [paragraph] }
    : seed % 4 === 1 ? { type: 'block_quote', children: [{ type: 'block_quote', children: [paragraph] }] }
      : seed % 4 === 2 ? heading : paragraph
  const tree = { type: 'document', astVersion: '3.0', children: [block] }
  process.stdout.write(JSON.stringify({ seed, tree }) + '\n')
}
