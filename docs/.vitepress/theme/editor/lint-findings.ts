// The findings the Lint tab lists. Except for fences and heading IDs, a fix is only looked up when it is asked for:
// fixEdits parses the document again for each finding.
import { fix, fixEdits, fixableRules, lint } from '../../engine.js'
import { applyByteEdits, byteToUtf16, lineAndColumn, type ByteEdit } from './offsets.ts'

export type LintOptions = { headingIds: string }
export type LintDiagnostic = { code: string; severity: string; message: string; range: { startOffset: number; endOffset: number } }
export type Finding = { diagnostic: LintDiagnostic; from: number; to: number; line: number; column: number; fixable: boolean }

const HEADING = 'snippet-in-heading-id'
// Only some findings of these rules have a fix, and only the engine knows which. fixableRules leaves out the first.
const LOOKED_UP = ['fence-title-syntax', HEADING]
const isFixable = (source: string, diagnostic: LintDiagnostic, options: LintOptions): boolean => {
  // fixEdits takes no options and writes the heading ID of the default mode; fix() follows the option.
  if (diagnostic.code === HEADING && options.headingIds !== 'keep-case') return false
  return LOOKED_UP.includes(diagnostic.code) ? findingEdits(source, diagnostic).length > 0 : (fixableRules as readonly string[]).includes(diagnostic.code)
}

export function lintFindings(source: string, options: LintOptions): Finding[] {
  const toUtf16 = byteToUtf16(source)
  const position = lineAndColumn(source)
  return (lint(source, options) as LintDiagnostic[]).map((diagnostic) => {
    const from = toUtf16(diagnostic.range.startOffset)
    const to = Math.max(from, toUtf16(diagnostic.range.endOffset))
    return { diagnostic, from, to, ...position(from), fixable: isFixable(source, diagnostic, options) }
  })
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
