// The findings the Lint tab lists. A fix is only looked up when it is asked for:
// fixEdits parses the document again for each finding.
import { fix, fixEdits, fixableRules, lint } from '../../engine.js'
import { applyByteEdits, byteToUtf16, lineAndColumn, type ByteEdit } from './offsets.ts'

export type LintOptions = { headingIds: string }
export type LintDiagnostic = { code: string; severity: string; message: string; range: { startOffset: number; endOffset: number } }
export type Finding = { diagnostic: LintDiagnostic; from: number; to: number; line: number; column: number; fixable: boolean; fixableAlone: boolean }

// fixableRules leaves out fence-title-syntax, which has a fix only where its message says so.
const isFixable = ({ code, message }: LintDiagnostic): boolean => (fixableRules as readonly string[]).includes(code)
  || (code === 'fence-title-syntax' && message.includes('lint --fix'))
// fixEdits takes no options and writes the heading ID of the default mode; fix() follows the option.
const isFixableAlone = (diagnostic: LintDiagnostic, options: LintOptions): boolean => isFixable(diagnostic)
  && (diagnostic.code !== 'snippet-in-heading-id' || options.headingIds === 'keep-case')

export function lintFindings(source: string, options: LintOptions): Finding[] {
  const toUtf16 = byteToUtf16(source)
  const position = lineAndColumn(source)
  return (lint(source, options) as LintDiagnostic[]).map((diagnostic) => {
    const from = toUtf16(diagnostic.range.startOffset)
    const to = Math.max(from, toUtf16(diagnostic.range.endOffset))
    return { diagnostic, from, to, ...position(from), fixable: isFixable(diagnostic), fixableAlone: isFixableAlone(diagnostic, options) }
  })
}

/** The source with one finding fixed, or null where its fix does not hold. */
export function fixOne(source: string, finding: Finding): string | null {
  const edits = findingEdits(source, finding.diagnostic)
  return edits.length ? applyByteEdits(source, edits).text : null
}

/** fix() applies what it can prove; the fixable findings it leaves get their own quick-fix edits. */
export function fixEvery(source: string, options: LintOptions): { text: string; remaining: number } {
  let text = fix(source, options).output as string
  const edits = (lint(text, options) as LintDiagnostic[]).filter((diagnostic) => isFixableAlone(diagnostic, options)).flatMap((diagnostic) => findingEdits(text, diagnostic))
  if (edits.length) text = applyByteEdits(text, edits).text
  return { text, remaining: lint(text, options).length }
}

function findingEdits(source: string, diagnostic: LintDiagnostic): ByteEdit[] {
  try { return fixEdits(source, diagnostic) ?? [] } catch { return [] }
}
