#!/usr/bin/env node
/*
 * Build ../carve-wasm with its package script and copy the web entry into
 * docs/.vitepress/carve-wasm.
 *
 * The Playground page imports the vendored WASM build directly to offer a
 * Rust engine that runs client-side. Whenever carve-rs or carve-wasm changes,
 * run `npm run sync-carve-wasm` (here) to refresh.
 *
 * Requires the Rust toolchain and wasm-pack on PATH. In the carve-wasm
 * checkout, run `npm ci --ignore-scripts` before this script.
 *   rustup target add wasm32-unknown-unknown
 *   cargo install wasm-pack   # or the prebuilt installer
 */

import { execSync } from 'node:child_process'
import {
  mkdirSync,
  copyFileSync,
  statSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '..')
// CARVE_WASM_DIR points at a checkout elsewhere, e.g. a worktree at a release tag.
const wasmRoot = resolve(process.env.CARVE_WASM_DIR || resolve(repoRoot, '../carve-wasm'))
const libDir = resolve(repoRoot, 'docs/.vitepress/carve-wasm')

// Keep the generated web entry in web/, so its relative reference to the
// package's shared WASM payload stays exactly as the release build wrote it.
const KEEP = [
  ['web/carve_wasm.js', 'web/carve_wasm.js'],
  ['web/carve_wasm.d.ts', 'web/carve_wasm.d.ts'],
  ['carve_wasm_bg.wasm', 'carve_wasm_bg.wasm'],
  ['carve_wasm_bg.wasm.d.ts', 'carve_wasm_bg.wasm.d.ts'],
]

if (!existsSync(wasmRoot)) {
  console.error(
    `carve-wasm not found at ${wasmRoot}.\n` +
      `Clone it next to this repo:\n` +
      `  cd .. && git clone https://github.com/markup-carve/carve-wasm.git\n`,
  )
  process.exit(1)
}

// The compiler flags remap the build host's source prefixes out of the artifact. Rust
// embeds panic locations as absolute paths, so a release build writes the
// developer's cargo home into the committed .wasm. The published carve-lang
// crate and its dependencies live under CARGO_HOME, so remapping it covers
// their panic locations as well as this checkout's own source paths.
const cargoHome =
  process.env.CARGO_HOME || resolve(homedir(), '.cargo')
const remap = [
  `--remap-path-prefix=${cargoHome}=/cargo`,
  `--remap-path-prefix=${wasmRoot}=/carve-wasm`,
].join(' ')

const { RUSTFLAGS = '', ...env } = process.env
console.log(`Building carve-wasm at ${wasmRoot}...`)
execSync('npm run build', {
  cwd: wasmRoot,
  stdio: 'inherit',
  // Cargo adds this variable to the flags in carve-wasm's .cargo/config.toml, which set
  // the stack size. RUSTFLAGS would replace them.
  env: {
    ...env,
    CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS: `${RUSTFLAGS} ${remap}`.trim(),
  },
})

const pkgDir = resolve(wasmRoot, 'pkg')
mkdirSync(libDir, { recursive: true })

let count = 0
for (const [source, destination] of KEEP) {
  const src = resolve(pkgDir, source)
  if (!statSync(src).isFile()) throw new Error(`Missing build output: ${src}`)
  const target = join(libDir, destination)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(src, target)
  count += 1
}
const manifest = readFileSync(resolve(wasmRoot, 'Cargo.toml'), 'utf8')
const version = manifest.match(/^version = \"([^\"]+)\"/m)?.[1]
if (!version) throw new Error('Missing carve-wasm package version')
writeFileSync(join(libDir, 'version.js'), `export const WASM_VERSION = ${JSON.stringify(version)}\n`)
console.log(`Copied ${count} files and version ${version} to ${libDir}`)
