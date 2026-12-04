import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export function measureWriterEscapeDivergence(work, outputs, engineHeads) {
  const documents = work.map((c, i) => {
    const written = Object.fromEntries(['js', 'php', 'rs'].map(engine => {
      const answer = outputs[engine]?.[i]
      if (typeof answer?.carve !== 'string') {
        throw new Error(`${c.id}: ${engine} did not return written Carve: ${JSON.stringify(answer)}`)
      }
      return [engine, answer.carve]
    }))
    return { id: c.id, written }
  })
  const differing = documents.filter(({ written }) => new Set(Object.values(written)).size > 1)
  const sampleDigest = createHash('sha256').update(JSON.stringify(work.map(c => ({ id: c.id, input: c.input, inputBytes: c.inputBytes, options: c.options })))).digest('hex')
  return { schema: 1, engineHeads, documents: documents.length, sampleDigest, differingCount: differing.length, differing }
}

export function checkWriterEscapeDivergence(report, baseline) {
  if (report.documents !== baseline.documents) throw new Error(`sample changed: ${report.documents} documents, baseline ${baseline.documents}`)
  if (report.sampleDigest !== baseline.sampleDigest) throw new Error('writer escape sample content changed; measure and review a new baseline')
  for (const engine of ['js', 'php', 'rs']) {
    if (report.engineHeads[engine] !== baseline.engineHeads[engine]) {
      throw new Error(`${engine} checkout is ${report.engineHeads[engine]}, expected pinned ${baseline.engineHeads[engine]}`)
    }
  }
  const old = new Set(baseline.differing.map(row => row.id))
  const newIds = report.differing.filter(row => !old.has(row.id)).map(row => row.id)
  if (report.differingCount > baseline.differingCount || newIds.length) {
    throw new Error(`writer escape divergence gate failed: ${baseline.differingCount} to ${report.differingCount} differing documents; new differing documents: ${newIds.join(', ') || '(previous differences shifted)'}`)
  }
}

export function runWriterEscapeDivergence(work, outputs, engineHeads, { baselinePath, reportPath, measureOnly }) {
  const report = measureWriterEscapeDivergence(work, outputs, engineHeads)
  if (reportPath) writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
  if (!measureOnly) checkWriterEscapeDivergence(report, JSON.parse(readFileSync(baselinePath, 'utf8')))
  console.log(`Writer escape divergence: ${report.differingCount}/${report.documents} documents differ across engines.`)
  return report
}
