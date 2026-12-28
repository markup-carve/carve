// The findings the Lint tab lists. fixEdits parses the document again for each finding, so many findings are answered
// from one run of fix(), and other rules are only looked up when a fix is asked for.
import { fix, fixEdits, fixableRules, lint, parse, render } from '../../engine.js'
import { applyByteEdits, byteToUtf16, lineAndColumn, type ByteEdit } from './offsets.ts'

export type LintOptions = { headingIds: string }
export type LintDiagnostic = { code: string; severity: string; message: string; path?: string; range: { startOffset: number; endOffset: number } }
export type Finding = { diagnostic: LintDiagnostic; from: number; to: number; line: number; column: number; fixable: boolean }

const FENCE = 'fence-title-syntax'
const HEADING = 'snippet-in-heading-id'
const CLOSING = 'heading-closing-hashes'
// Below this many findings, asking for each one is cheaper than fix() with its several passes.
const BATCH_FROM = 20

export function lintFindings(source: string, options: LintOptions): Finding[] {
  const toUtf16 = byteToUtf16(source)
  const position = lineAndColumn(source)
  const diagnostics = lint(source, options) as LintDiagnostic[]
  const isFixable = fixableTest(source, diagnostics, options)
  return diagnostics.map((diagnostic) => {
    const from = toUtf16(diagnostic.range.startOffset)
    const to = Math.max(from, toUtf16(diagnostic.range.endOffset))
    return { diagnostic, from, to, ...position(from), fixable: isFixable(diagnostic) }
  })
}

/** Tells for each finding whether fixOne changes the text. */
function fixableTest(source: string, diagnostics: LintDiagnostic[], options: LintOptions): (diagnostic: LintDiagnostic) => boolean {
  const lookUp = (diagnostic: LintDiagnostic): boolean => findingEdits(source, diagnostic).length > 0
  const many = (code: string): LintDiagnostic[] => {
    const found = diagnostics.filter((diagnostic) => diagnostic.code === code)
    return found.length < BATCH_FROM ? [] : found
  }
  const fences = many(FENCE)
  const fixedFences = fences.length ? batchFixed(source, FENCE, fences, options).fixed : null
  const fenceFixable = new Map<LintDiagnostic, boolean>()
  const isFenceFixable = (diagnostic: LintDiagnostic): boolean => {
    if (!fenceFixable.has(diagnostic)) fenceFixable.set(diagnostic, fixedFences?.has(diagnostic) || lookUp(diagnostic))
    return fenceFixable.get(diagnostic)!
  }
  // fix() always rewrites fences too. One it gives up, though it has a fix of its own, can take headings along.
  const gaveUpFence = (left: LintDiagnostic[]): boolean => {
    const paths = new Set(left.filter(({ code }) => code === FENCE).map(({ path }) => path))
    return diagnostics.some((diagnostic) => diagnostic.code === FENCE && paths.has(diagnostic.path) && isFenceFixable(diagnostic))
  }
  // fixEdits takes no options and writes the heading ID of the default mode; fix() follows the option.
  const headings = options.headingIds === 'keep-case' ? many(HEADING) : []
  const fixedHeadings = headings.length ? headingsWithOwnFix(source, headings, options, lookUp, gaveUpFence) : null
  let tree: unknown
  return (diagnostic) => {
    if (diagnostic.code === FENCE) return isFenceFixable(diagnostic)
    if (diagnostic.code === HEADING) return options.headingIds === 'keep-case' && (fixedHeadings?.has(diagnostic) ?? lookUp(diagnostic))
    // Without its closing run, a heading line that holds nothing else is no heading, and the engine gives no edits.
    if (diagnostic.code === CLOSING) return hasTextBefore(tree ??= parse(source, options), diagnostic)
    return (fixableRules as readonly string[]).includes(diagnostic.code)
  }
}

type Batch = { output: string; fixed: Set<LintDiagnostic>; left: LintDiagnostic[] }

/** The findings of one rule that fix() fixes, and all that are left. A fix keeps the tree path of a fence or heading. */
function batchFixed(source: string, code: string, found: LintDiagnostic[], options: LintOptions): Batch {
  try {
    const rules = Object.fromEntries(fixableRules.filter((rule) => rule !== code).map((rule) => [rule, 'off' as const]))
    const output = fix(source, { ...options, rules }).output as string
    const left = lint(output, options) as LintDiagnostic[]
    const paths = new Set(left.filter((diagnostic) => diagnostic.code === code).map(({ path }) => path))
    return { output, left, fixed: new Set(found.filter(({ path }) => path !== undefined && !paths.has(path))) }
  } catch { return { output: source, left: found, fixed: new Set() } }
}

/** fix() runs several passes, so it also fixes headings whose ID only an earlier pass set free; those are looked up. */
function headingsWithOwnFix(source: string, found: LintDiagnostic[], options: LintOptions, lookUp: (diagnostic: LintDiagnostic) => boolean, gaveUp: (left: LintDiagnostic[]) => boolean): Set<LintDiagnostic> {
  const { output, fixed, left } = batchFixed(source, HEADING, found, options)
  const missed = gaveUp(left) ? found.filter((diagnostic) => !fixed.has(diagnostic) && lookUp(diagnostic)) : []
  if (!fixed.size) return new Set(missed)
  const tree = parse(output, options)
  const before = renderedIds(source, options)
  const free = [...fixed].filter(({ path }) => {
    const id = idAt(tree, path!)
    return id !== undefined && !before.has(id)
  })
  // A link to a missing ID makes fixEdits refuse every heading, so one lookup speaks for all of them.
  if (free.length && !lookUp(free[0])) return new Set()
  const own = new Set(free)
  return new Set([...missed, ...[...fixed].filter((diagnostic) => own.has(diagnostic) || lookUp(diagnostic))])
}

type TreeNode = { attrs?: { id?: string }; children?: { pos?: { startOffset: number } }[] }

function nodeAt(tree: unknown, path = ''): TreeNode | undefined {
  return path.split('/').slice(1).reduce((parent, key) => (parent as Record<string, unknown> | undefined)?.[key], tree) as TreeNode | undefined
}

function idAt(tree: unknown, path: string): string | undefined {
  return nodeAt(tree, path)?.attrs?.id
}

function hasTextBefore(tree: unknown, { path, range }: LintDiagnostic): boolean {
  const start = nodeAt(tree, path)?.children?.[0]?.pos?.startOffset
  return start !== undefined && start < range.startOffset
}

function renderedIds(source: string, options: LintOptions): Set<string> {
  return new Set([...render(source, options).matchAll(/ id="([^"]+)"/g)].map((match) => match[1]))
}

/** How many findings fixEvery fixes: fix() also handles headings that have no fix of their own. */
export function countFixable(source: string, options: LintOptions, findings: Finding[]): number {
  const fixable = findings.filter((finding) => finding.fixable)
  const headings = findings.filter((finding) => finding.diagnostic.code === HEADING)
  const alone = headings.filter((finding) => finding.fixable).length
  return alone === headings.length ? fixable.length : fixable.length - alone + Math.max(alone, fixedHeadings(source, options))
}

function fixedHeadings(source: string, options: LintOptions): number {
  try { return (fix(source, options).applied as Record<string, number>)[HEADING] ?? 0 } catch { return 0 }
}

/** The source with one finding fixed, or null where its fix does not hold. */
export function fixOne(source: string, finding: Finding): string | null {
  const edits = findingEdits(source, finding.diagnostic)
  return edits.length ? applyByteEdits(source, edits).text : null
}

/** fix() applies what it can prove; the fixable findings it leaves get their own quick-fix edits. */
export function fixEvery(source: string, options: LintOptions): { text: string; remaining: number } {
  let text = fix(source, options).output as string
  const edits = lintFindings(text, options).filter((finding) => finding.fixable).flatMap((finding) => findingEdits(text, finding.diagnostic))
  if (edits.length) text = applyByteEdits(text, edits).text
  return { text, remaining: lint(text, options).length }
}

function findingEdits(source: string, diagnostic: LintDiagnostic): ByteEdit[] {
  try { return fixEdits(source, diagnostic) ?? [] } catch { return [] }
}
