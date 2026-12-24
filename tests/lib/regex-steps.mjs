// A backtracking RegExp matcher that counts its steps, so a growth test gives the same result on a loaded machine.
// It covers the syntax the lint rows use and throws on anything else.
import assert from 'node:assert/strict'

const QUANTIFIERS = { '*': [0, Infinity], '+': [1, Infinity], '?': [0, 1] }

function parse(source) {
  let at = 0
  let groups = 0
  const names = []
  const unsupported = () => { throw new SyntaxError(`regex-steps: unsupported syntax at ${at} in ${source}`) }

  function escape() {
    const [text] = /^\\(?:[pPu]\{[^}]*\}|u[\dA-Fa-f]{4}|x[\dA-Fa-f]{2}|[dDwWsStnrfv]|[^\w])/.exec(source.slice(at)) ?? unsupported()
    at += text.length
    return text
  }

  function characterClass() {
    const start = at++
    while (source[at] !== ']') {
      if (at >= source.length) unsupported()
      if (source[at] === '\\') escape()
      else at++
    }
    return source.slice(start, ++at)
  }

  function group() {
    const [open, name] = /^\((?:\?:|\?<([A-Za-z_]\w*)>|(?!\?))/.exec(source.slice(at)) ?? unsupported()
    at += open.length
    const index = open === '(?:' ? 0 : ++groups
    if (name) names.push([name, index])
    const body = alternatives()
    if (source[at++] !== ')') unsupported()
    return index ? { type: 'capture', index, body } : body
  }

  function atom() {
    const char = source[at]
    if (char === '(') return group()
    if (char === '[') return { type: 'char', source: characterClass() }
    if (char === '\\') return { type: 'char', source: escape() }
    if (/[*+?{}\]]/.test(char)) unsupported()
    at++
    if (char === '^') return { type: 'start' }
    if (char === '$') return { type: 'end' }
    return { type: 'char', source: char }
  }

  function term() {
    const firstGroup = groups
    const body = atom()
    const range = QUANTIFIERS[source[at]]
    if (!range) return body
    // A repeat resets the captures inside it on every round, which the matcher does not do.
    if (groups !== firstGroup || body.type === 'start' || body.type === 'end') unsupported()
    at++
    const lazy = source[at] === '?'
    if (lazy) at++
    return { type: 'repeat', min: range[0], max: range[1], lazy, body }
  }

  function alternatives() {
    const options = [[]]
    while (at < source.length && source[at] !== ')') {
      if (source[at] === '|') {
        at++
        options.push([])
      } else options.at(-1).push(term())
    }
    return { type: 'alternatives', options }
  }

  const tree = alternatives()
  if (at < source.length) unsupported()
  return { tree, groups, names }
}

function compile(tree, flags) {
  const program = []
  let loops = 0
  const emit = (instruction) => program.push(instruction) - 1

  const emitters = {
    start: () => emit({ op: 'start' }),
    end: () => emit({ op: 'end' }),
    char(node) {
      const pattern = new RegExp(`^(?:${node.source})$`, flags)
      const known = new Map()
      emit({
        op: 'char',
        accepts(char) {
          if (!known.has(char)) known.set(char, pattern.test(char))
          return known.get(char)
        },
      })
    },
    capture(node) {
      emit({ op: 'save', slot: 2 * node.index })
      visit(node.body)
      emit({ op: 'save', slot: 2 * node.index + 1 })
    },
    alternatives(node) {
      const jumps = []
      node.options.forEach((option, index) => {
        const last = index === node.options.length - 1
        const split = last ? undefined : program[emit({ op: 'split' })]
        if (split) split.first = program.length
        option.forEach(visit)
        if (split) {
          jumps.push(program[emit({ op: 'jump' })])
          split.second = program.length
        }
      })
      for (const jump of jumps) jump.to = program.length
    },
    repeat(node) {
      if (node.min === 1) visit(node.body)
      const loop = `loop${loops++}`
      const split = emit({ op: 'split' })
      emit({ op: 'save', slot: loop })
      const body = program.length
      visit(node.body)
      // A round that matched nothing fails, as in ECMAScript.
      emit({ op: 'advanced', slot: loop })
      if (node.max === Infinity) emit({ op: 'jump', to: split })
      const [enter, leave] = [body - 1, program.length]
      Object.assign(program[split], node.lazy ? { first: leave, second: enter } : { first: enter, second: leave })
    },
  }
  const visit = (node) => emitters[node.type](node)

  visit(tree)
  emit({ op: 'match' })
  return program
}

export class StepLimitError extends Error {}

/** A pattern that adds the steps of each match to a counter and checks the match against the native RegExp. */
export class CountingRegExp {
  #native
  #program
  #groups
  #names
  #unicode

  constructor(source, flags = '') {
    if (/[^dgu]/.test(flags)) throw new SyntaxError(`regex-steps: unsupported flags ${flags}`)
    this.#native = new RegExp(source, `${flags.replace('g', '')}g`)
    const { tree, groups, names } = parse(source)
    this.#unicode = flags.includes('u')
    this.#program = compile(tree, this.#unicode ? 'u' : '')
    this.#groups = groups
    this.#names = names
  }

  /** `counter` is `{ steps, limit }`; passing the limit throws a StepLimitError. */
  exec(text, counter, from = 0) {
    for (let start = from; start <= text.length; start += this.#charAt(text, start)?.length ?? 1) {
      const slots = this.#matchAt(text, start, counter)
      if (slots) return this.#checked(text, from, this.#result(text, slots))
    }
    return this.#checked(text, from, null)
  }

  #checked(text, from, found) {
    this.#native.lastIndex = from
    const match = this.#native.exec(text)
    const expected = match && { index: match.index, values: [...match], groups: { ...match.groups } }
    assert.deepEqual(found, expected, `regex-steps differs from RegExp for ${this.#native}`)
    return found
  }

  #result(text, slots) {
    const values = Array.from({ length: this.#groups + 1 }, (_, i) => (
      slots[2 * i + 1] === undefined ? undefined : text.slice(slots[2 * i], slots[2 * i + 1])
    ))
    const groups = Object.fromEntries(this.#names.map(([name, index]) => [name, values[index]]))
    return { index: slots[0], values, groups }
  }

  #charAt(text, at) {
    return this.#unicode && at < text.length ? String.fromCodePoint(text.codePointAt(at)) : text[at]
  }

  #matchAt(text, start, counter) {
    const slots = { 0: start }
    // Entries are a branch to try ({ pc, at }) or a slot value to put back ({ slot, value }).
    const undo = []
    let pc = 0
    let at = start
    const save = (slot, value) => {
      undo.push({ slot, value: slots[slot] })
      slots[slot] = value
    }
    const backtrack = () => {
      while (undo.length) {
        const entry = undo.pop()
        if (entry.slot === undefined) {
          pc = entry.pc
          at = entry.at
          return true
        }
        slots[entry.slot] = entry.value
      }
      return false
    }
    const run = {
      start: () => at === 0,
      end: () => at === text.length,
      char(instruction, char) {
        if (char === undefined || !instruction.accepts(char)) return false
        at += char.length
        return true
      },
      save(instruction) {
        save(instruction.slot, at)
        return true
      },
      advanced: (instruction) => slots[instruction.slot] !== at,
      jump(instruction) {
        pc = instruction.to
        return true
      },
      split(instruction) {
        undo.push({ pc: instruction.second, at })
        pc = instruction.first
        return true
      },
    }
    for (;;) {
      if (++counter.steps > counter.limit) throw new StepLimitError(`more than ${counter.limit} steps`)
      const instruction = this.#program[pc++]
      if (instruction.op === 'match') {
        slots[1] = at
        return slots
      }
      const char = instruction.op === 'char' ? this.#charAt(text, at) : undefined
      if (!run[instruction.op](instruction, char) && !backtrack()) return null
    }
  }
}

// Steps for the small input of a shape; an exponential pattern stops here instead of hanging.
const SMALL_LIMIT = 1e6

/**
 * The shapes on which `run(text, counter)` grows faster than linear, one line each. A shape is [make, small, big].
 * The steps may grow by at most a tenth more than the input.
 */
export function superlinear(shapes, run) {
  const slow = []
  for (const [name, [make, small, big]] of Object.entries(shapes)) {
    const [short, long] = [make(small), make(big)]
    const base = { steps: 0, limit: SMALL_LIMIT }
    const grown = { steps: 0, limit: Infinity }
    try {
      run(short, base)
      grown.limit = Math.ceil(1.1 * base.steps * long.length / short.length)
      run(long, grown)
    } catch (error) {
      if (!(error instanceof StepLimitError)) throw error
      slow.push(`${name}: ${error.message} for ${grown.steps ? long.length : short.length} characters`)
    }
  }
  return slow
}
