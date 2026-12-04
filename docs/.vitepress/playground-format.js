// The playground's Format action: rewrite Carve source through the canonical
// writer of the selected engine. A WASM build without the writer export makes
// Rust mode fall back to carve-js and say so.

/** Use the 0.2 format operation; accept the older compatibility export too. */
export function wasmWriter(mod) {
  if (mod && typeof mod.format === 'function') return mod.format
  return mod && typeof mod.toCarveWithOptions === 'function' ? mod.toCarveWithOptions : null
}

/**
 * @param {string} source
 * @param {{ engine: 'js' | 'rust', alignTables: boolean,
 *   jsFormat: (source: string, options: object) => string,
 *   wasmFormat: ((source: string, options: object) => string) | null }} opts
 * @returns {{ text: string, engine: 'js' | 'rust', fellBack: boolean }}
 */
export function formatCarve(source, { engine, alignTables, jsFormat, wasmFormat }) {
  const options = { alignTables: alignTables === true }
  if (engine === 'rust' && wasmFormat) {
    return { text: wasmFormat(source, options), engine: 'rust', fellBack: false }
  }
  return { text: jsFormat(source, options), engine: 'js', fellBack: engine === 'rust' }
}
