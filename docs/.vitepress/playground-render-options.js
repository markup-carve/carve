// The one standard extension both Playground engines render with, in the option form of each engine.
import { tableChart, withExtensions } from '@markup-carve/carve/extensions'

export const JS_EXTENSIONS = withExtensions(tableChart())
export const WASM_EXTENSIONS = {
  extensions: ['carve.tableChart'],
  renderers: { 'carve.tableChart': 'standard' },
}
