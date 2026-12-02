<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick, defineAsyncComponent } from 'vue'
import { withBase } from 'vitepress'
import { carveToCarve, carveToHtml, carveToAstJson, carveToMarkdownWithReport, carveToPlainTextWithReport, carveToAnsiWithReport, headingLevelShift, lintCarve, migrateBbcode, migrateDjot, migrateHtml, migrateMarkdown, Profile, type LintWarning } from '@markup-carve/carve'
import { diffCodeTransformer } from '@markup-carve/carve-grammars/shiki/diff'
// @ts-expect-error - local ESM helper without TS resolution context
import { carveExtensions } from '../../carve-extensions.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { PLAYGROUND_CODE_LANGUAGES, playgroundDataGrammars } from '../../playground-code-languages.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { renderMathIn } from '../../render-math.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { encodeShare, decodeShare } from '../../share-link.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { formatCarve, wasmWriter } from '../../playground-format.js'
import { isDiffPre } from '../../diff-fences.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { ansiToHtml } from '../../ansi-html.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { diffLines, foldDiff } from '../../line-diff.js'
// @ts-expect-error - local ESM helper without TS resolution context
import { SNIPPETS } from '../../examples/snippets.js'

// Render the JS engine with every documented extension enabled, so the demo
// showcases the full feature set (real Mermaid extension, wikilinks, tabs,
// TOC, permalinks, citations, …). The Rust/WASM engine renders the extensions
// carve-rs ships (via its `toHtmlFull` binding) - most of the same set, minus
// a few JS-only extensions (tabs, code-group, heading-level-shift, …).
const JS_EXTENSIONS = carveExtensions()
// The canonical feature-demo document (also used by the VS Code extension),
// loaded as raw Carve source via vite-plugin-carve.
import { source as DEFAULT_SOURCE } from '../../examples/demo.crv'

// Hosted sandbox for the PHP implementation (carve-php). PHP cannot
// run in the browser, so this engine opens out to the sandbox instead of
// rendering in-page like the JS and Rust engines.
const PHP_SANDBOX_URL = 'https://sandbox.dereuromark.de/sandbox/carve'

const source = ref(DEFAULT_SOURCE)
const fullscreen = ref(false)
// Off by default: aligned tables and other column-sensitive source read best unwrapped.
const wrapLines = ref(false)
const WRAP_KEY = 'carve-playground-wrap'

type HeadingIds = 'keep-case' | 'lower' | 'ascii' | 'ascii-lower' | 'ascii-strict' | 'ascii-strict-lower'
type ProfileChoice = 'full' | 'article' | 'comment' | 'minimal'
type Output = 'html' | 'tree' | 'lint' | 'fmt' | 'markdown' | 'plain' | 'ansi'
const headingValues: HeadingIds[] = ['keep-case', 'lower', 'ascii', 'ascii-lower', 'ascii-strict', 'ascii-strict-lower']
const profileValues: ProfileChoice[] = ['full', 'article', 'comment', 'minimal']
const headingShiftValues = [0, 1, 2, 3, 4, 5]
const outputTabs: { id: Output; label: string }[] = [
  { id: 'html', label: 'HTML source' }, { id: 'tree', label: 'Tree JSON' },
  { id: 'lint', label: 'Lint' }, { id: 'fmt', label: 'Formatted source' },
  { id: 'markdown', label: 'Markdown' }, { id: 'plain', label: 'Plain text' },
  { id: 'ansi', label: 'ANSI' },
]
const headingIds = ref<HeadingIds>('keep-case')
const profile = ref<ProfileChoice>('full')
const selectedProfile = computed(() => Profile[profile.value]())
const headingShift = ref(0)
const sections = ref(true)
const smartTypography = ref(true)
// On for the visitor's own documents, as 0.1 always rendered them; received links turn it off.
const rawHtmlEnabled = ref(true)
const optionsOpen = ref(false)
const output = ref<Output>('html')
const renderOptions = computed(() => ({
  profile: selectedProfile.value,
  lowercaseHeadingIds: headingIds.value.includes('lower'),
  asciiHeadingIds: (headingIds.value.includes('strict') ? 'strict' : headingIds.value.includes('ascii') ? 'fold' : 'off') as 'strict' | 'fold' | 'off',
  sections: sections.value,
  smartTypography: smartTypography.value,
  allowRawHtml: rawHtmlEnabled.value && !fromSharedLink.value,
}))
const htmlExtensions = computed(() => headingShift.value ? [...JS_EXTENSIONS, headingLevelShift({ shift: headingShift.value })] : JS_EXTENSIONS)
function safeValue<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? value as T : fallback
}


// Received documents keep raw HTML off, including after draft restoration.
const fromSharedLink = ref(false)
const sharedEngine = ref<Engine | null>(null)
// Feedback for the share button. It reports through the icon (plus an
// aria-live line for screen readers) rather than a text label beside it: a
// label that appears and disappears would reflow the toolbar row each time.
const shareState = ref<'idle' | 'copied' | 'error'>('idle')
const shareMessage = ref('')
let shareStatusTimer: ReturnType<typeof setTimeout> | undefined

async function applyShareLink(): Promise<boolean> {
  if (typeof window === 'undefined') return false
  const state = await decodeShare(window.location.hash)
  if (!state) return false
  fromSharedLink.value = true
  source.value = state.source
  sharedEngine.value = state.engine === 'rust' ? 'rust' : 'js'
  engine.value = sharedEngine.value
  const saved = state.options ?? {}
  profile.value = safeValue(saved.profile, profileValues, 'full')
  headingIds.value = safeValue(saved.headingIds, headingValues, 'keep-case')
  headingShift.value = typeof saved.headingShift === 'number' && headingShiftValues.includes(saved.headingShift) ? saved.headingShift : 0
  sections.value = saved.sections === undefined ? true : saved.sections === true
  smartTypography.value = saved.smartTypography === undefined ? true : saved.smartTypography === true
  rawHtmlEnabled.value = false
  output.value = safeValue(state.output, outputTabs.map(tab => tab.id), 'html')
  return true
}

// The note reports a fallback only when one happened. Once the vendored build
// honors `rawHtml`, a Rust-mode link renders on Rust and there is nothing extra
// to say.
const sharedFellBackToJs = computed<boolean>(
  () =>
    sharedEngine.value === 'rust' &&
    (wasmError.value !== null || (wasmReady.value && !wasmCanDisableRawHtml.value)),
)

const sharedNoteText = computed<string>(() =>
  sharedFellBackToJs.value
    ? 'shared link: raw HTML off, JS engine'
    : 'shared link: raw HTML off',
)

const sharedNoteTitle = computed<string>(() =>
  sharedFellBackToJs.value
    ? 'This document arrived in a link made in Rust (WASM) mode. This vendored WASM build cannot turn raw HTML off, so it renders here on the JS engine instead - which carries a few extensions carve-rs does not, so the output can differ from what the sender saw.'
    : 'This document arrived in a link, so raw HTML is not rendered',
)

function shareUrl(encoded: string): string {
  const { origin, pathname, search } = window.location
  return `${origin}${pathname}${search}#${encoded}`
}

function flashShareStatus(state: 'copied' | 'error', message: string): void {
  shareState.value = state
  shareMessage.value = message
  clearTimeout(shareStatusTimer)
  shareStatusTimer = setTimeout(() => {
    shareState.value = 'idle'
    shareMessage.value = ''
  }, 2500)
}

const shareTitle = computed<string>(() =>
  shareState.value === 'idle' ? 'Copy a link to this document' : shareMessage.value,
)

async function copyShareLink(): Promise<void> {
  const encoded = await encodeShare({ source: source.value, engine: engine.value, output: output.value, options: { profile: profile.value, headingIds: headingIds.value, headingShift: headingShift.value, sections: sections.value, smartTypography: smartTypography.value, rawHtml: renderOptions.value.allowRawHtml } })
  if (encoded === null) {
    flashShareStatus('error', 'Too long to share as a link')
    return
  }
  const url = shareUrl(encoded)
  window.history.replaceState(null, '', url)
  try {
    await navigator.clipboard.writeText(url)
    flashShareStatus('copied', 'Link copied')
  } catch {
    // Clipboard access can be refused (permissions, insecure origin). The
    // address bar now holds the link either way, so say so instead of failing.
    flashShareStatus('copied', 'Link is in the address bar')
  }
}

const DRAFT_KEY = 'carve-playground-draft'
let draftReady = false
let draftTimer: ReturnType<typeof setTimeout> | undefined
function readDraft(): { source: string; shared: boolean } | null {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')
    if (!draft || typeof draft !== 'object' || typeof draft.source !== 'string') return null
    return { source: draft.source, shared: draft.shared !== false }
  } catch {
    return null
  }
}
function writeDraft(): void {
  clearTimeout(draftTimer)
  draftTimer = undefined
  if (!draftReady) return
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ v: 1, source: source.value, shared: fromSharedLink.value })) }
  catch { /* Storage blocked or full: the draft is not kept. */ }
}
function saveDraft(): void {
  if (!draftReady) return
  clearTimeout(draftTimer)
  draftTimer = setTimeout(writeDraft, 400)
}
// Leaving the page or the playground inside the save delay still keeps the last edit.
function flushDraft(): void {
  if (draftTimer !== undefined) writeDraft()
}
watch([source, fromSharedLink], saveDraft)
// A share link in the URL wins over the saved draft.
async function restoreState(): Promise<void> {
  if (await applyShareLink()) return
  const draft = readDraft()
  if (!draft) return
  fromSharedLink.value = draft.shared
  if (draft.shared) rawHtmlEnabled.value = false
  if (draft.source === source.value) return
  formattedText = draft.source
  source.value = draft.source
  formatNote.value = 'draft restored'
}
function resetToDemo(): void {
  clearTimeout(draftTimer)
  draftReady = false
  try { localStorage.removeItem(DRAFT_KEY) } catch { /* nothing stored */ }
  // A reload, not an edit: undo could otherwise bring a shared document back into an untainted session.
  window.location.replace(`${window.location.pathname}${window.location.search}`)
}
type ImportFormat = 'markdown' | 'djot' | 'bbcode' | 'html'
const importFormats: { id: ImportFormat; label: string }[] = [
  { id: 'markdown', label: 'Markdown / GFM' },
  { id: 'djot', label: 'Djot' },
  { id: 'bbcode', label: 'BBCode' },
  { id: 'html', label: 'HTML' },
]
const IMPORTERS = { markdown: migrateMarkdown, djot: migrateDjot, bbcode: migrateBbcode, html: migrateHtml }
type ImportDiagnostic = { code: string; severity: string; message: string }
const importOpen = ref(false)
const importText = ref('')
const importFormat = ref<ImportFormat>('markdown')
const importResult = ref<{ source: string; diagnostics: ImportDiagnostic[] } | null>(null)
const importError = ref('')
const importConfirm = ref(false)
const importInput = ref<HTMLTextAreaElement | null>(null)
const importButton = ref<HTMLButtonElement | null>(null)
function openImport(): void {
  importOpen.value = true
  importConfirm.value = false
  void nextTick(() => importInput.value?.focus())
}
function closeImport(): void {
  importOpen.value = false
  importConfirm.value = false
  void nextTick(() => (importButton.value?.offsetParent ? importButton.value : moreButton.value)?.focus())
}
watch([importText, importFormat], () => { importResult.value = null; importError.value = ''; importConfirm.value = false })
function convertImport(): void {
  importError.value = ''
  importConfirm.value = false
  try {
    const result = IMPORTERS[importFormat.value](importText.value)
    importResult.value = { source: result.value, diagnostics: [...result.report.diagnostics] }
  } catch (error) {
    importResult.value = null
    importError.value = error instanceof Error ? error.message : String(error)
  }
}
function applyImport(): void {
  if (!importResult.value) return
  replaceSource(importResult.value.source)
  const label = importFormats.find(f => f.id === importFormat.value)?.label ?? importFormat.value
  formatNote.value = `imported from ${label} (Ctrl+Z restores)`
  closeImport()
}

function clearSource(): void {
  editorRef.value?.replaceAll('')
  source.value = ''
  formattedText = ''
  if (typeof window !== 'undefined' && window.location.hash) window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  shareState.value = 'idle'
  shareMessage.value = ''
  formatNote.value = 'cleared (Ctrl+Z restores)'
  editorRef.value?.focus()
  if (!editorRef.value) void nextTick(() => editorRef.value?.focus())
}

// --- Format: rewrite the source through the selected engine's canonical writer. ---
const alignTables = ref(true)
const formatNote = ref('')
// The text the last format produced; any other edit clears the note.
let formattedText: string | null = null
const FORMAT_FALLBACK_NOTE = 'formatted with the JS engine: the bundled Rust build has no writer'

function formatResultFor(text: string, writer = wasmFormat) {
  return formatCarve(text, { engine: engine.value, alignTables: alignTables.value, jsFormat: carveToCarve, wasmFormat: writer })
}
async function formatSource(): Promise<void> {
  if (engine.value === 'rust') await ensureWasm()
  const before = source.value
  try {
    const result = formatResultFor(before)
    formattedText = result.text
    editorRef.value?.replaceAll(result.text)
    source.value = result.text
    formatNote.value = result.fellBack ? FORMAT_FALLBACK_NOTE : result.text === before ? 'already formatted' : 'formatted'
  } catch (err) {
    formatNote.value = `format failed: ${err instanceof Error ? err.message : String(err)}`
  }
}

watch(source, (value) => {
  if (value !== formattedText) formatNote.value = ''
})

// --- Engine selection: JS (default, in-page) or Rust/WASM (in-page, lazy). ---
type Engine = 'js' | 'rust'
const engine = ref<Engine>('js')

// The Rust engine is the carve-rs parser compiled to WASM (vendored under
// ../../carve-wasm). It is loaded lazily on first selection so the JS-only
// experience never pays for the ~250 KB module download.
let wasmRender: ((source: string, options: object) => string) | null = null
// The build's canonical writer, or null when the build omits it.
let wasmFormat: ((source: string, options: object) => string) | null = null
const wasmCanFormat = ref(false)
const wasmReady = ref(false)
const wasmError = ref<string | null>(null)
// Whether the vendored build honors `rawHtml: false`. See the probe below.
const wasmCanDisableRawHtml = ref(false)

// A document whose passthrough must not be emitted, used to MEASURE the option
// rather than assume it. `toHtmlWithOptions` ignores an unrecognized key by
// design, so a bundle predating the option would accept `rawHtml: false`,
// render the passthrough anyway, and report nothing.
const RAW_HTML_PROBE = '```=html\n<b>probe</b>\n```\n'

async function ensureWasm(): Promise<void> {
  if (wasmRender || typeof window === 'undefined') return
  try {
    // @ts-expect-error - vendored WASM glue without TS resolution context
    const mod = await import('../../carve-wasm/carve_wasm.js')
    await mod.default() // instantiate the WASM module (resolves its own .wasm)
    // `toHtmlWithOptions` with `full: true` renders the extension set carve-rs
    // ships, which is what `toHtmlFull` did, and additionally takes the options
    // a shared document needs.
    const render = mod.toHtmlWithOptions as (source: string, options: object) => string
    wasmCanDisableRawHtml.value = !render(RAW_HTML_PROBE, { rawHtml: false }).includes(
      '<b>probe</b>',
    )
    wasmFormat = wasmWriter(mod)
    wasmCanFormat.value = wasmFormat !== null
    wasmRender = render
    wasmReady.value = true
    // A shared document selected Rust before this probe could run. If the build
    // cannot serve it, move the selection back rather than leaving a disabled
    // button lit: the toolbar has to name the engine that is rendering.
    if (fromSharedLink.value && !wasmCanDisableRawHtml.value) engine.value = 'js'
  } catch (err) {
    wasmError.value = err instanceof Error ? err.message : String(err)
    // A shared document has to render SOMEWHERE, and the JS engine is loaded
    // and can turn raw HTML off. Only a document this visitor typed is left
    // looking at the load failure, which is information they asked for by
    // selecting the engine.
    if (fromSharedLink.value) engine.value = 'js'
  }
}

// Rust may render with raw HTML off only if this WASM build honors that option.
const rustMayRender = computed<boolean>(
  () => (rawHtmlEnabled.value && !fromSharedLink.value) || wasmCanDisableRawHtml.value,
)

watch(engine, (e) => {
  if (e === 'rust') void ensureWasm()
})

const outputEl = ref<HTMLElement | null>(null)
// Async so CodeMirror (~100 KB gzip) loads only on the playground page, not with
// the theme bundle every docs page shares.
const CarveEditor = defineAsyncComponent(() => import('./CarveEditor.vue'))
// What the editor wants rendered instead of `source` while the cursor sits on an empty list marker.
const previewSource = ref<string | null>(null)
const editorRef = ref<{
  focus: () => void
  replaceAll: (text: string) => void
  scroller: () => HTMLElement | null
  topLine: () => number
  lineOffset: (line: number) => number
  select: (from: number, to: number) => void
} | null>(null)
// The editor's scroll container stands in for the old textarea in scroll sync.
const sourceEl = computed<HTMLElement | null>(() => editorRef.value?.scroller() ?? null)

// Proportional scroll sync between the source and rendered panes.
//
// The guard cannot be a flag released one animation frame later: engines that
// dispatch `scroll` asynchronously, or that keep fractional scroll offsets, find
// it already released when the echo of our own write arrives, and the two panes
// then push each other indefinitely instead of settling. So remember the offset
// we wrote and ignore the event matching it, whichever frame it arrives in, and
// let only the pane the user is actually driving push the other one.
const expectedScroll = new WeakMap<HTMLElement, number>()
let scrollOwner: HTMLElement | null = null

function claimScroll(el: HTMLElement | null): void {
  if (el) scrollOwner = el
}

function setScrollTop(el: HTMLElement, top: number): void {
  const next = Math.max(0, Math.min(top, el.scrollHeight - el.clientHeight))
  if (Math.abs(el.scrollTop - next) < 1) {
    // A sub-pixel write still fires `scroll` in some engines, which is enough to
    // keep an echo loop alive on its own.
    return
  }
  expectedScroll.set(el, next)
  el.scrollTop = next
}

function isEcho(el: HTMLElement): boolean {
  const expected = expectedScroll.get(el)
  if (expected === undefined) return false
  // Consumed either way: a write whose echo never arrived (the engine coalesced
  // it, or a re-render clamped the offset) must not swallow a later real gesture
  // that happens to land on the same offset.
  expectedScroll.delete(el)

  return Math.abs(el.scrollTop - expected) < 1
}

function shouldSync(from: HTMLElement): boolean {
  if (isEcho(from)) return false

  return !scrollOwner || scrollOwner === from
}

function syncScroll(from: HTMLElement, to: HTMLElement): void {
  const range = from.scrollHeight - from.clientHeight
  const ratio = range > 0 ? from.scrollTop / range : 0
  setScrollTop(to, ratio * (to.scrollHeight - to.clientHeight))
}

// The preview's `data-source-line` blocks as (line, top) points in scroll
// coordinates, increasing in both, closed by an end-of-document sentinel. Null
// when the engine wrote no anchors, and the panes fall back to proportional sync.
type Anchor = { line: number; top: number }
function previewAnchors(output: HTMLElement): Anchor[] | null {
  const base = output.getBoundingClientRect().top - output.scrollTop
  const points: Anchor[] = []
  for (const el of output.querySelectorAll<HTMLElement>('[data-source-line]')) {
    const line = Number(el.dataset.sourceLine)
    const top = el.getBoundingClientRect().top - base
    const last = points[points.length - 1]
    if (Number.isFinite(line) && (!last || (line > last.line && top >= last.top))) points.push({ line, top })
  }
  if (!points.length) return null
  if (points[0].line > 1) points.unshift({ line: 1, top: 0 })
  const lines = source.value.split('\n').length + 1
  points.push({ line: Math.max(lines, points[points.length - 1].line + 1), top: Math.max(output.scrollHeight, points[points.length - 1].top) })
  return points
}
// Piecewise-linear map between the two axes of the anchor list.
function interpolate(points: Anchor[], value: number, from: 'line' | 'top', to: 'line' | 'top'): number {
  let i = 0
  while (i < points.length - 2 && points[i + 1][from] <= value) i++
  const a = points[i]
  const b = points[i + 1]
  const span = b[from] - a[from]
  const t = span > 0 ? Math.min(1, Math.max(0, (value - a[from]) / span)) : 0
  return a[to] + t * (b[to] - a[to])
}

function onSourceScroll(): void {
  const source = sourceEl.value
  const output = outputEl.value
  if (!source || !output || !shouldSync(source)) return
  const anchors = previewAnchors(output)
  const editor = editorRef.value
  if (!anchors || !editor || atEnd(source)) return syncScroll(source, output)
  setScrollTop(output, interpolate(anchors, editor.topLine(), 'line', 'top'))
}
// At either end of its range a pane maps to the other's end: the panes differ in
// height, so the top line alone would leave the last blocks out of view.
function atEnd(el: HTMLElement): boolean {
  return el.scrollTop <= 0 || el.scrollTop >= el.scrollHeight - el.clientHeight - 1
}

// After typing or moving the cursor, bring the block it is in into view in the
// preview, unless it is already visible. Kept apart from scroll sync so reading
// the preview while the cursor rests does not pull it back.
let followLine: number | null = null
function onCursor(line: number): void {
  followLine = line
  void nextTick(followCursor)
}
function followCursor(): void {
  const output = outputEl.value
  if (followLine === null || !output) return
  const anchors = previewAnchors(output)
  if (!anchors) return
  const y = interpolate(anchors, followLine, 'line', 'top')
  const margin = Math.min(48, output.clientHeight / 4)
  if (y >= output.scrollTop + margin && y <= output.scrollTop + output.clientHeight - margin) return
  setScrollTop(output, y - output.clientHeight / 3)
}
function onOutputScroll(): void {
  const source = sourceEl.value
  const output = outputEl.value
  if (!source || !output || !shouldSync(output)) return
  // A gesture in the preview supersedes a restore still pending from the last
  // re-render, so the reader is not pulled back to where they were before it.
  outputScrollRestorePending = false
  followLine = null
  const anchors = previewAnchors(output)
  const editor = editorRef.value
  if (!anchors || !editor || atEnd(output)) return syncScroll(output, source)
  setScrollTop(source, editor.lineOffset(interpolate(anchors, output.scrollTop, 'top', 'line')))
}

// `v-html` replaces the preview's children whenever the document changes, which
// resets its scroll offset to the top on every keystroke. Capture the offset
// before Vue patches the DOM and put it back after, and again after the
// post-processing steps that change the pane's height.
let outputScrollBeforeRender = 0
let outputScrollRestorePending = false
// Post-processing is asynchronous, so a pass can still be awaiting Mermaid or math
// when the next render starts. Only the pass belonging to the current render may
// restore, or clear the pending state it did not set.
let renderGeneration = 0

function restoreOutputScroll(): void {
  if (!outputScrollRestorePending || !outputEl.value) return
  setScrollTop(outputEl.value, outputScrollBeforeRender)
}

// Render result plus the wall-clock time the parse+render took, so the UI can
// surface how fast each engine is. `ms` is null while the result is a status
// placeholder (WASM still loading or failed) rather than a real render.
const rendered = computed<{ html: string; ms: number | null }>(() => {
  // Rust engine: render in-page once the WASM module has instantiated.
  if (engine.value === 'rust') {
    if (wasmError.value) {
      return {
        html: `<pre class="carve-playground-error">Failed to load the Rust (WASM) engine: ${escapeHtml(wasmError.value)}</pre>`,
        ms: null,
      }
    }
    if (!wasmReady.value) {
      return {
        html: `<pre class="carve-playground-note">Loading the Rust (WASM) engine…</pre>`,
        ms: null,
      }
    }
  }
  try {
    const useWasm = engine.value === 'rust' && wasmRender && rustMayRender.value && headingShift.value === 0
    const t0 = performance.now()
    let out = (
      useWasm
        ? wasmRender!(previewSource.value ?? source.value, {
            full: true,
            rawHtml: renderOptions.value.allowRawHtml,
            sections: sections.value,
            smartTypography: smartTypography.value,
            lowercaseHeadingIds: renderOptions.value.lowercaseHeadingIds,
            asciiHeadingIds: renderOptions.value.asciiHeadingIds,
            profile: profile.value,
          })
        : carveToHtml(previewSource.value ?? source.value, {
            extensions: htmlExtensions.value,
            ...renderOptions.value,
            // Block anchors for scroll sync and cursor follow; the HTML pane strips them.
            sourceLine: true,
          })
    ) as string
    const ms = performance.now() - t0
    // The demo references images with a doc-relative path; resolve it against
    // the site base so it loads from /public regardless of the page URL shape.
    out = out.replace(/src="images\//g, `src="${withBase('/images/')}`)
    return { html: out, ms }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { html: `<pre class="carve-playground-error">${escapeHtml(message)}</pre>`, ms: null }
  }
})

const html = computed<string>(() => rendered.value.html)
// The HTML pane shows canonical output: the anchors are stripped, unless the
// document spells the attribute itself, which then needs a render without them.
const rawHtml = computed<string>(() => {
  const text = previewSource.value ?? source.value
  if (engine.value === 'rust' && rustMayRender.value && headingShift.value === 0) return html.value.replace(/ data-source-line="\d+"/g, '')
  if (!text.includes('data-source-line')) return html.value.replace(/ data-source-line="\d+"/g, '')
  try {
    return carveToHtml(text, { extensions: htmlExtensions.value, ...renderOptions.value })
  } catch {
    return html.value
  }
})

// One-line status for the toolbar: the active engine and its last render time.
// Gate the render-time text behind mount: `performance.now()` differs between
// the server-rendered build and the client, so showing it during SSR causes a
// Vue hydration mismatch. Pre-mount renders just the engine label (stable on
// both sides); the timing appears once the client takes over.
const tree = computed(() => {
  try { return JSON.stringify(carveToAstJson(source.value, { extensions: htmlExtensions.value, profile: selectedProfile.value, lowercaseHeadingIds: renderOptions.value.lowercaseHeadingIds, asciiHeadingIds: renderOptions.value.asciiHeadingIds }), null, 2) }
  catch (error) { return error instanceof Error ? error.message : String(error) }
})
const lintResult = computed<{ findings: LintWarning[]; error: string | null }>(() => {
  try { return { findings: lintCarve(source.value, { lowercaseHeadingIds: renderOptions.value.lowercaseHeadingIds, asciiHeadingIds: renderOptions.value.asciiHeadingIds }), error: null } }
  catch (error) { return { findings: [], error: error instanceof Error ? error.message : String(error) } }
})
const findingsJson = computed(() => lintResult.value.error ?? JSON.stringify(lintResult.value.findings, null, 2))
function selectFinding(finding: LintWarning): void { editorRef.value?.select(finding.start, finding.end) }
function replaceSource(next: string): void {
  formattedText = next
  editorRef.value?.replaceAll(next)
  source.value = next
}
const formatResult = computed(() => {
  try { return { ...formatResultFor(source.value, wasmReady.value ? wasmFormat : null), error: false } }
  catch (error) { return { text: error instanceof Error ? error.message : String(error), fellBack: false, error: true } }
})
const formatted = computed(() => formatResult.value.text)
type DiffEntry = { kind: 'same' | 'add' | 'del'; text: string } | { kind: 'skip'; count: number }
const formatDiff = computed<{ entries: DiffEntry[]; added: number; removed: number } | null>(() => {
  if (output.value !== 'fmt' || formatResult.value.error) return null
  const entries = diffLines(source.value, formatted.value) as DiffEntry[]
  return { entries: foldDiff(entries, 3), added: entries.filter(e => e.kind === 'add').length, removed: entries.filter(e => e.kind === 'del').length }
})
const exported = computed<{ text: string; losses: number } | null>(() => {
  try {
    const text = source.value
    const result = output.value === 'markdown'
      ? carveToMarkdownWithReport(text, { profile: selectedProfile.value, smartTypography: smartTypography.value, lowercaseHeadingIds: renderOptions.value.lowercaseHeadingIds, asciiHeadingIds: renderOptions.value.asciiHeadingIds })
      : output.value === 'plain' ? carveToPlainTextWithReport(text, { profile: selectedProfile.value })
      : output.value === 'ansi' ? carveToAnsiWithReport(text, { profile: selectedProfile.value }) : null
    return result ? { text: result.value, losses: result.totalLosses } : null
  } catch (error) { return { text: error instanceof Error ? error.message : String(error), losses: 0 } }
})
const OUTPUT_FILES: Record<Output, { name: string; type: string }> = {
  html: { name: 'document.html', type: 'text/html' },
  tree: { name: 'document.json', type: 'application/json' },
  lint: { name: 'lint.json', type: 'application/json' },
  fmt: { name: 'formatted.crv', type: 'text/plain' },
  markdown: { name: 'document.md', type: 'text/markdown' },
  plain: { name: 'document.txt', type: 'text/plain' },
  ansi: { name: 'document.ansi.txt', type: 'text/plain' },
}
const copied = ref<'source' | 'output' | null>(null)
let copiedTimer: ReturnType<typeof setTimeout> | undefined
function settledOutput(tab: Output): string | null { return output.value === tab ? activeOutput.value : null }
async function copyText(which: 'source' | 'output'): Promise<void> {
  try {
    const text = which === 'source' ? source.value : settledOutput(output.value)
    if (text === null) return
    await navigator.clipboard.writeText(text)
    copied.value = which
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => { copied.value = null }, 1500)
  } catch {
    copied.value = null
  }
}
async function download(which: 'source' | 'output'): Promise<void> {
  const tab = output.value
  const file = which === 'source' ? { name: 'document.crv', type: 'text/plain' } : OUTPUT_FILES[tab]
  const text = which === 'source' ? source.value : settledOutput(tab)
  if (text === null) return
  const blob = new Blob([text], { type: `${file.type};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
const ansiHtml = computed(() => output.value === 'ansi' && exported.value ? ansiToHtml(exported.value.text) : '')
const activeOutput = computed(() => output.value === 'html' ? rawHtml.value : output.value === 'tree' ? tree.value : output.value === 'lint' ? findingsJson.value : output.value === 'fmt' ? formatted.value : exported.value?.text ?? '')
const outputEngine = computed(() => output.value === 'html' ? renderStatus.value : output.value === 'fmt' ? (formatResult.value.fellBack ? 'JS (Rust writer unavailable)' : engine.value === 'rust' ? 'Rust (WASM)' : 'JS') : 'JS (0.1 API)')
const exampleChoice = ref('')
function loadExample(id: string): void {
  exampleChoice.value = ''
  const snippet = SNIPPETS.find(s => s.id === id)
  if (!snippet) return
  replaceSource(snippet.source)
  formatNote.value = `example: ${snippet.label} (Ctrl+Z restores)`
}
const moreOpen = ref(false)
const moreEl = ref<HTMLElement | null>(null)
const moreButton = ref<HTMLButtonElement | null>(null)
function closeMore(refocus = false): void { moreOpen.value = false; if (refocus) moreButton.value?.focus() }
function onDocumentPointer(event: PointerEvent): void {
  if (moreOpen.value && moreEl.value && !moreEl.value.contains(event.target as Node)) moreOpen.value = false
}
const mounted = ref(false)
const renderStatus = computed<string>(() => {
  if (engine.value === 'rust') {
    if (wasmError.value) return 'Rust (WASM): load failed'
    if (!wasmReady.value) return 'Rust (WASM): loading…'
  }
  // The renderer can fall back to JS for raw HTML safety or heading shift.
  const label = engine.value === 'rust' && rustMayRender.value && headingShift.value === 0 ? 'Rust (WASM)' : 'JS'
  const ms = mounted.value ? rendered.value.ms : null
  return ms === null ? label : `${label}: ${ms < 1 ? ms.toFixed(3) : ms.toFixed(2)} ms`
})

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// --- Mermaid (Tier-3 extension): render fenced `mermaid` code blocks client-side. ---
let mermaidInit = false
let mermaidSeq = 0

async function renderMermaid(): Promise<void> {
  const root = outputEl.value
  if (typeof window === 'undefined' || !root) return
  // `pre.mermaid` is the real Mermaid extension's output (JS engine, extensions
  // on); `pre > code.language-mermaid` is the plain code block the Rust/WASM
  // engine emits (no extensions). Render both.
  const blocks = root.querySelectorAll<HTMLElement>(
    'pre.mermaid, pre > code.language-mermaid',
  )
  if (!blocks.length) return
  const mermaid = (await import('mermaid')).default
  const dark = document.documentElement.classList.contains('dark')
  // Re-initialize per render so a theme toggle is picked up.
  //
  // `loose` is what makes a diagram's click directives and HTML labels active,
  // and the rendered SVG goes in through innerHTML. That is fine for a diagram
  // this visitor typed and not fine for one that arrived in a link, so a
  // shared document renders under mermaid's own `strict` sanitizer instead.
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: fromSharedLink.value ? 'strict' : 'loose',
    theme: dark ? 'dark' : 'default',
  })
  mermaidInit = true
  for (const el of Array.from(blocks)) {
    const pre = el.tagName === 'PRE' ? el : el.parentElement
    if (!pre) continue
    const definition = el.textContent ?? ''
    try {
      const { svg } = await mermaid.render(`carve-mermaid-${mermaidSeq++}`, definition)
      const figure = document.createElement('div')
      figure.className = 'mermaid-rendered'
      figure.innerHTML = svg
      pre.replaceWith(figure)
    } catch {
      // Leave the original code block in place on a parse error.
    }
  }
}

// --- Chart (FencedRender `chart` json preset): render via Chart.js. ---
// The chart() preset emits a `div.chart` wrapping a
// `script[type=application/json]` config. Read that config, swap in a
// <canvas>, and draw it.
let chartSeq = 0
async function renderCharts(): Promise<void> {
  const root = outputEl.value
  if (typeof window === 'undefined' || !root) return
  const blocks = root.querySelectorAll<HTMLElement>('div.chart')
  if (!blocks.length) return
  const Chart = (await import('chart.js/auto')).default
  for (const el of Array.from(blocks)) {
    if (el.dataset.chartDone) continue
    const script = el.querySelector('script[type="application/json"]')
    if (!script) continue
    let config: unknown
    try {
      config = JSON.parse(script.textContent ?? '')
    } catch {
      continue // leave the raw block on invalid JSON
    }
    const canvas = document.createElement('canvas')
    canvas.id = `carve-chart-${chartSeq++}`
    el.replaceChildren(canvas)
    el.dataset.chartDone = '1'
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      new Chart(canvas, config as any)
    } catch {
      // leave the empty canvas on a bad config
    }
  }
}

// --- Spoiler (Tier-2): inline `:spoiler[…]` blurs, reveals on click/keyboard.
// Block `::: spoiler` is a native <details>, so it needs no JS. ---
function wireSpoilers(): void {
  const root = outputEl.value
  if (!root) return
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('span.spoiler'))) {
    if (el.dataset.spoilerWired) continue
    el.dataset.spoilerWired = '1'
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', 'Spoiler, activate to reveal')
    el.title = 'Click to reveal'
    const toggle = (): void => {
      const revealed = el.classList.toggle('revealed')
      el.title = revealed ? 'Click to hide' : 'Click to reveal'
    }
    el.addEventListener('click', toggle)
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        toggle()
      }
    })
  }
}

// --- Syntax highlighting: Shiki, lazy-loaded, dual-theme. ---
// The carve renderer emits plain `<code class="language-x">`; highlight it
// client-side so the Playground output matches the rest of the docs. Shiki is
// already bundled (VitePress uses it) and loaded lazily here so it costs
// nothing until the first render. Dual-theme output uses CSS variables, so
// VitePress's existing `.dark .shiki` styling switches light/dark with no
// re-highlight.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let highlighterPromise: Promise<any> | null = null
function getHighlighter(): Promise<unknown> {
  if (!highlighterPromise) {
    highlighterPromise = (async () => {
      const { createHighlighter } = await import('shiki')
      // The repo's Carve TextMate grammar, so `language-carve` blocks highlight too.
      const carveGrammar = (await import('@markup-carve/carve-grammars/textmate/carve.tmLanguage.json')).default
      const csvGrammar = (await import('@markup-carve/carve-grammars/textmate/csv.tmLanguage.json')).default
      const tsvGrammar = (await import('@markup-carve/carve-grammars/textmate/tsv.tmLanguage.json')).default
      // The same Carve theme rules the docs code blocks get from carveMarkdown().
      const { carveLightTheme, carveDarkTheme } = await import('@markup-carve/carve-grammars/shiki/themes')
      return createHighlighter({
        themes: [carveLightTheme, carveDarkTheme],
        langs: [...PLAYGROUND_CODE_LANGUAGES, carveGrammar as never, ...playgroundDataGrammars(csvGrammar, tsvGrammar) as never[]],
      })
    })()
  }
  return highlighterPromise
}

async function highlightCode(): Promise<void> {
  const root = outputEl.value
  if (typeof window === 'undefined' || !root) return
  const codes = [...root.querySelectorAll<HTMLElement>('pre > code[class*="language-"]')].filter(
    (c) => !c.classList.contains('language-mermaid'),
  )
  if (!codes.length) return
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hl = (await getHighlighter()) as any
  const loaded: string[] = hl.getLoadedLanguages()
  for (const code of codes) {
    const pre = code.parentElement
    if (!pre) continue
    const cls = [...code.classList].find((c) => c.startsWith('language-'))
    const lang = cls ? cls.slice('language-'.length) : ''
    if (!loaded.includes(lang)) continue // unknown language: leave the plain block
    try {
      const isLanguageDiff = isDiffPre(pre)
      const out = hl.codeToHtml(code.textContent ?? '', {
        lang,
        themes: { light: 'github-light', dark: 'github-dark' },
        transformers: isLanguageDiff ? [diffCodeTransformer()] : [],
      }) as string
      const tmp = document.createElement('div')
      tmp.innerHTML = out
      const shikiPre = tmp.firstElementChild
      if (shikiPre instanceof HTMLElement) {
        shikiPre.dataset.lang = lang
        // Keep the block's scroll anchor on the highlighted replacement.
        if (pre.dataset.sourceLine) shikiPre.dataset.sourceLine = pre.dataset.sourceLine
        pre.replaceWith(shikiPre)
      }
    } catch {
      // Leave the original code block in place on a highlight error.
    }
  }
}

function codePillIcon(kind: 'copy' | 'check'): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.classList.add('code-pill-icon')
  const paths = kind === 'copy'
    ? [
        'M8 8h10v12H8z',
        'M6 16H4V4h12v2',
      ]
    : [
        'M20 6 9 17l-5-5',
      ]
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    svg.appendChild(path)
  }
  return svg
}

// --- Code-block chrome: on hover, show the language and a click-to-copy icon.
// Runs after highlight so it covers Shiki blocks (tagged with data-lang) and
// any plain `language-x` block left un-highlighted. ---
function decorateCodeBlocks(): void {
  const root = outputEl.value
  if (!root) return
  for (const pre of Array.from(root.querySelectorAll<HTMLElement>('pre'))) {
    if (pre.dataset.pill) continue
    const code = pre.querySelector('code')
    let lang = pre.dataset.lang ?? ''
    if (!lang && code) {
      const cls = [...code.classList].find((c) => c.startsWith('language-'))
      lang = cls ? cls.slice('language-'.length) : ''
    }
    if (!lang || lang === 'mermaid') continue
    pre.dataset.pill = '1'
    const pill = document.createElement('div')
    pill.className = 'code-pill'
    const label = document.createElement('span')
    label.className = 'code-pill-lang'
    label.textContent = lang
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'code-pill-copy'
    btn.setAttribute('aria-label', 'Copy code')
    btn.title = 'Copy code'
    btn.replaceChildren(codePillIcon('copy'))
    btn.addEventListener('click', () => {
      const text = (code ?? pre).textContent ?? ''
      void navigator.clipboard?.writeText(text).then(() => {
        btn.replaceChildren(codePillIcon('check'))
        setTimeout(() => {
          btn.replaceChildren(codePillIcon('copy'))
        }, 1200)
      })
    })
    pill.append(label, btn)
    pre.appendChild(pill)
  }
}

// Mermaid first (it replaces blocks), then highlight code, then render math.
async function postProcessOutput(): Promise<void> {
  const generation = renderGeneration
  await renderMermaid()
  await renderCharts()
  wireSpoilers()
  await highlightCode()
  decorateCodeBlocks()
  await renderMathIn(outputEl.value)
  if (generation !== renderGeneration) return
  // Last, because every step above changes the pane's height.
  restoreOutputScroll()
  outputScrollRestorePending = false
  followCursor()
  followLine = null
}

let debounce: ReturnType<typeof setTimeout> | undefined
function schedulePostProcess(): void {
  if (typeof window === 'undefined') return
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    void nextTick(postProcessOutput)
  }, 200)
}

// Runs before Vue patches the DOM, so it reads the offset the reader is at.
watch(html, () => {
  renderGeneration++
  outputScrollBeforeRender = outputEl.value?.scrollTop ?? 0
  outputScrollRestorePending = true
  void nextTick(() => {
    restoreOutputScroll()
    followCursor()
  })
})
watch(html, schedulePostProcess)
onMounted(() => {
  mounted.value = true
  // Before the first post-process, so a shared document is what gets
  // highlighted, mermaid-rendered and math-rendered.
  void restoreState().then(() => { draftReady = true; return nextTick(postProcessOutput) })
  window.addEventListener('beforeunload', flushDraft)
  document.addEventListener('pointerdown', onDocumentPointer)
  window.addEventListener('keydown', onKeydown)
  try {
    wrapLines.value = localStorage.getItem(WRAP_KEY) === '1'
  } catch {
    // Storage blocked (private mode, sandboxed preview): keep the default.
  }
})
onBeforeUnmount(() => {
  clearTimeout(shareStatusTimer)
  flushDraft()
  window.removeEventListener('beforeunload', flushDraft)
  document.removeEventListener('pointerdown', onDocumentPointer)
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(debounce)
})

function toggleWrap(): void {
  wrapLines.value = !wrapLines.value
  try {
    localStorage.setItem(WRAP_KEY, wrapLines.value ? '1' : '0')
  } catch {
    // Not persisted; the toggle still applies to this visit.
  }
}

// --- Full screen ---
function toggleFullscreen(): void {
  fullscreen.value = !fullscreen.value
}
function onKeydown(e: KeyboardEvent): void {
  // The editor handled it already (closing a completion list or a lint tooltip).
  if (e.key !== 'Escape' || e.defaultPrevented) return
  if (importOpen.value) { closeImport(); return }
  if (moreOpen.value) { closeMore(true); return }
  if (fullscreen.value) fullscreen.value = false
}
// Avoid an "unused" warning while keeping the flag meaningful to tooling.
void mermaidInit
</script>

<template>
  <div class="carve-playground" :class="{ fullscreen }">
    <div class="pg-toolbar">
      <div class="pg-engines" role="group" aria-label="Rendering engine">
        <span class="pg-engines-label">Engine</span>
        <button
          class="pg-engine"
          type="button"
          :class="{ active: engine === 'js' }"
          :aria-pressed="engine === 'js'"
          @click="engine = 'js'"
        >
          JS
        </button>
        <button
          class="pg-engine"
          type="button"
          :class="{ active: engine === 'rust' }"
          :aria-pressed="engine === 'rust'"
          :disabled="fromSharedLink && sharedFellBackToJs"
          :title="
            fromSharedLink && sharedFellBackToJs
              ? 'The WASM engine cannot render this shared document - either this vendored build cannot turn raw HTML off, or it failed to load'
              : undefined
          "
          @click="engine = 'rust'"
        >
          Rust (WASM)
        </button>
        <a
          class="pg-engine pg-engine-link"
          :href="PHP_SANDBOX_URL"
          target="_blank"
          rel="noopener"
          title="Open the PHP sandbox in a new tab"
        >
          PHP ↗
        </a>
      </div>
      <div class="pg-toolbar-right">
        <button
          class="pg-btn pg-icon-btn"
          type="button"
          :class="{ 'is-copied': shareState === 'copied', 'is-error': shareState === 'error' }"
          :title="shareTitle"
          aria-label="Copy a link to this document"
          @click="copyShareLink"
        >
          <svg
            v-if="shareState === 'idle'"
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.6" y1="10.7" x2="15.4" y2="6.3" />
            <line x1="8.6" y1="13.3" x2="15.4" y2="17.7" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline v-if="shareState === 'copied'" points="20 6 9 17 4 12" />
            <template v-else>
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </template>
          </svg>
        </button>
        <span class="pg-sr-only" role="status" aria-live="polite">{{ shareMessage }}</span>
        <div class="pg-split" role="group" aria-label="Format">
          <button
            class="pg-btn"
            type="button"
            :title="
              engine === 'rust' && !wasmCanFormat
                ? 'Format the source. This Rust build has no writer, so this uses the JS formatter.'
                : 'Format the source with the canonical Carve writer (Ctrl+Z undoes it)'
            "
            @click="formatSource"
          >
            Format
          </button>
          <button
            class="pg-btn pg-icon-btn"
            type="button"
            :class="{ active: alignTables }"
            :aria-pressed="alignTables"
            :title="alignTables ? 'Align tables when formatting: on' : 'Align tables when formatting: off'"
            aria-label="Align tables"
            @click="alignTables = !alignTables"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="16" rx="1.5" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <line x1="9.5" y1="4" x2="9.5" y2="20" />
              <line x1="15" y1="4" x2="15" y2="20" />
            </svg>
          </button>
        </div>
        <div class="pg-secondary">
          <select
            class="pg-btn pg-select"
            :value="exampleChoice"
            aria-label="Load an example"
            title="Replace the source with a short example (Ctrl+Z restores)"
            @change="loadExample(($event.target as HTMLSelectElement).value)"
          >
            <option value="" disabled>Examples</option>
            <option v-for="snippet in SNIPPETS" :key="snippet.id" :value="snippet.id">{{ snippet.label }}</option>
          </select>
          <button
            ref="importButton"
            class="pg-btn"
            type="button"
            title="Import Markdown, GFM, Djot, BBCode or HTML as Carve"
            aria-label="Import a document from another format"
            aria-haspopup="dialog"
            @click="openImport"
          >
            Import
          </button>
          <button class="pg-btn" type="button" title="Empty the editor (Ctrl+Z restores)" aria-label="Clear the source" @click="clearSource">Clear</button>
          <button class="pg-btn" type="button" title="Discard the saved draft and reload the demo document" aria-label="Reset to the demo document" @click="resetToDemo">Reset to demo</button>
        </div>
        <div ref="moreEl" class="pg-more" @keydown.esc.stop="closeMore(true)">
          <button ref="moreButton" class="pg-btn" type="button" :aria-expanded="moreOpen" aria-controls="pg-more-menu" aria-label="More actions" @click="moreOpen = !moreOpen">More</button>
          <div v-if="moreOpen" id="pg-more-menu" class="pg-more-menu" role="group" aria-label="More actions">
            <select class="pg-btn pg-select" :value="exampleChoice" aria-label="Load an example" @change="closeMore(); loadExample(($event.target as HTMLSelectElement).value)">
              <option value="" disabled>Examples</option>
              <option v-for="snippet in SNIPPETS" :key="snippet.id" :value="snippet.id">{{ snippet.label }}</option>
            </select>
            <button class="pg-btn" type="button" aria-label="Import a document from another format" aria-haspopup="dialog" @click="closeMore(); openImport()">Import</button>
            <button class="pg-btn" type="button" @click="closeMore(); clearSource()">Clear</button>
            <button class="pg-btn" type="button" @click="resetToDemo">Reset to demo</button>
            <button class="pg-btn pg-more-narrow" type="button" :aria-expanded="optionsOpen" aria-controls="pg-options" @click="closeMore(); optionsOpen = !optionsOpen">Options</button>
          </div>
        </div>
        <button class="pg-btn pg-options-btn" type="button" :aria-expanded="optionsOpen" aria-controls="pg-options" @click="optionsOpen = !optionsOpen">Options</button>
        <button
          class="pg-btn pg-icon-btn"
          type="button"
          :class="{ active: wrapLines }"
          :aria-pressed="wrapLines"
          :title="wrapLines ? 'Wrap long lines: on' : 'Wrap long lines: off (scroll horizontally)'"
          aria-label="Wrap long lines"
          @click="toggleWrap"
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M3 12h15a3 3 0 0 1 0 6h-4" />
            <polyline points="16 16 14 18 16 20" />
            <line x1="3" y1="18" x2="10" y2="18" />
          </svg>
        </button>
        <button
          class="pg-btn pg-icon-btn"
          type="button"
          :class="{ active: fullscreen }"
          :aria-pressed="fullscreen"
          :title="fullscreen ? 'Exit full screen (Esc)' : 'Full screen'"
          aria-label="Full screen"
          @click="toggleFullscreen"
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-if="!fullscreen" d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            <path v-else d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
          </svg>
        </button>
      </div>
    </div>
    <fieldset v-if="optionsOpen" id="pg-options" class="pg-options">
      <legend>Render options</legend>
      <label>Profile <select v-model="profile"><option v-for="value in profileValues" :key="value" :value="value">{{ value }}</option></select></label>
      <label>Heading IDs <select v-model="headingIds"><option v-for="value in headingValues" :key="value" :value="value">{{ value }}</option></select></label>
      <label title="Moves each heading down">Heading shift <select v-model.number="headingShift"><option v-for="value in headingShiftValues" :key="value" :value="value">{{ value }}</option></select></label>
      <label><input v-model="sections" type="checkbox"> Sections</label>
      <label><input v-model="smartTypography" type="checkbox"> Smart typography</label>
      <label title="Received links always keep raw HTML off"><input v-model="rawHtmlEnabled" type="checkbox" :disabled="fromSharedLink"> Raw HTML</label>
    </fieldset>
    <div class="pg-grid">
      <div class="pane">
        <div class="pane-label-row">
          <label>Carve source</label>
          <span v-if="formatNote" class="pg-shared-note" role="status">{{ formatNote }}</span>
          <span class="pg-pane-actions">
          <button
            class="pg-pane-btn"
            type="button"
            :aria-label="copied === 'source' ? 'Copied' : 'Copy the source'"
            :title="copied === 'source' ? 'Copied' : 'Copy the source'"
            @click="copyText('source')"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline v-if="copied === 'source'" points="20 6 9 17 4 12" />
              <template v-else><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></template>
            </svg>
          </button>
          <button class="pg-pane-btn" type="button" :aria-label="'Download the source as document.crv'" :title="'Download the source as document.crv'" @click="download('source')">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 4v11" /><polyline points="7 10 12 15 17 10" /><path d="M5 20h14" />
            </svg>
          </button>
          </span>

        </div>
        <div
          class="carve-editor-wrap"
          @pointerenter="claimScroll(sourceEl)"
          @wheel.passive="claimScroll(sourceEl)"
          @touchstart.passive="claimScroll(sourceEl)"
          @focusin="claimScroll(sourceEl)"
          @keydown="claimScroll(sourceEl)"
          @scroll.capture="onSourceScroll"
        >
          <ClientOnly>
            <CarveEditor
              ref="editorRef"
              v-model="source"
              :wrap="wrapLines"
              @preview="previewSource = $event"
              @cursor="onCursor"
              :get-highlighter="getHighlighter"
            />
          </ClientOnly>
        </div>
      </div>
      <div class="pane">
        <div class="pane-label-row">
          <label>Rendered HTML</label>
          <span
            v-if="fromSharedLink"
            class="pg-shared-note"
            role="note"
            :title="sharedNoteTitle"
          >
            {{ sharedNoteText }}
          </span>
        </div>
        <div
          ref="outputEl"
          class="output carve carve-render"
          v-html="html"
          @pointerenter="claimScroll(outputEl)"
          @wheel.passive="claimScroll(outputEl)"
          @touchstart.passive="claimScroll(outputEl)"
          @scroll="onOutputScroll"
        />
      </div>
      <div class="pane pane-full">
        <div class="pane-label-row">
          <div class="pg-output-tabs" role="group" aria-label="Output type">
            <button v-for="tab in outputTabs" :key="tab.id" class="pg-output-tab" type="button" :aria-pressed="output === tab.id" @click="output = tab.id">{{ tab.label }}</button>
          </div>
          <span v-if="output === 'ansi'" class="pg-shared-note">escape codes shown as styles</span>
          <span v-if="exported?.losses" class="pg-shared-note" :title="`The ${output} export cannot spell ${exported.losses} construct(s)`">{{ exported.losses }} {{ exported.losses === 1 ? 'loss' : 'losses' }}</span>
          <span class="pg-status" aria-live="polite">{{ outputEngine }}</span>
          <span class="pg-pane-actions">
          <button
            class="pg-pane-btn"
            type="button"
            :aria-label="copied === 'output' ? 'Copied' : 'Copy this output'"
            :title="copied === 'output' ? 'Copied' : 'Copy this output'"
            @click="copyText('output')"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline v-if="copied === 'output'" points="20 6 9 17 4 12" />
              <template v-else><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></template>
            </svg>
          </button>
          <button class="pg-pane-btn" type="button" :aria-label="`Download as ${OUTPUT_FILES[output].name}`" :title="`Download as ${OUTPUT_FILES[output].name}`" @click="download('output')">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 4v11" /><polyline points="7 10 12 15 17 10" /><path d="M5 20h14" />
            </svg>
          </button>
          </span>
        </div>
        <div v-if="output === 'lint'" class="raw pg-lint">
          <p v-if="lintResult.error" class="pg-lint-empty">{{ lintResult.error }}</p>
          <p v-else-if="!lintResult.findings.length" class="pg-lint-empty">No lint findings.</p>
          <template v-else>
            <div class="pg-lint-head">
              <span>{{ lintResult.findings.length }} {{ lintResult.findings.length === 1 ? 'finding' : 'findings' }}</span>
            </div>
            <ul class="pg-lint-list">
              <li v-for="(finding, index) in lintResult.findings" :key="index" :class="`pg-sev-${(finding.severity ?? 'warning').toLowerCase()}`">
                <button
                  class="pg-lint-item"
                  type="button"
                  :title="`Select line ${finding.line}, column ${finding.column} in the editor`"
                  @click="selectFinding(finding)"
                >
                  <span class="pg-lint-sev">{{ finding.severity ?? 'warning' }}</span>
                  <code class="pg-lint-code">{{ finding.rule }}</code>
                  <span class="pg-lint-msg">{{ finding.message }}</span>
                  <span class="pg-lint-pos">{{ finding.line }}:{{ finding.column }}</span>
                </button>
              </li>
            </ul>
          </template>
        </div>
        <div v-else-if="output === 'fmt' && formatDiff" class="raw pg-diff">
          <div class="pg-lint-head">
            <span v-if="formatDiff.added || formatDiff.removed">
              <span class="pg-diff-count-add">+{{ formatDiff.added }}</span> <span class="pg-diff-count-del">-{{ formatDiff.removed }}</span> lines against the current source
            </span>
            <span v-else-if="source === formatted">Already formatted.</span>
            <span v-else>Only the final newline differs.</span>
            <button
              v-if="source !== formatted"
              class="pg-btn pg-btn-small"
              type="button"
              title="Replace the source with the formatted source (Ctrl+Z undoes it)"
              aria-label="Apply the formatted source"
              @click="formatSource"
            >
              Apply
            </button>
          </div>
          <div v-if="formatDiff.added || formatDiff.removed" class="pg-diff-lines" role="table" aria-label="Changes the formatter makes">
            <template v-for="(entry, index) in formatDiff.entries" :key="index">
              <div v-if="entry.kind === 'skip'" class="pg-diff-skip" role="row"><span role="cell">... {{ entry.count }} unchanged {{ entry.count === 1 ? 'line' : 'lines' }}</span></div>
              <div v-else :class="`pg-diff-${entry.kind}`" role="row">
                <span class="pg-diff-sign" role="cell" :aria-label="entry.kind === 'add' ? 'added' : entry.kind === 'del' ? 'removed' : 'unchanged'">{{ entry.kind === 'add' ? '+' : entry.kind === 'del' ? '-' : ' ' }}</span>
                <span role="cell">{{ entry.text || ' ' }}</span>
              </div>
            </template>
          </div>
        </div>
        <pre v-else-if="output === 'ansi'" class="raw pg-ansi" aria-label="ANSI output, escape codes shown as styles" v-html="ansiHtml" />
        <pre v-else class="raw" aria-live="polite">{{ activeOutput }}</pre>
      </div>
    </div>

    <div v-if="importOpen" class="pg-modal-backdrop" @click.self="closeImport">
      <div class="pg-modal" role="dialog" aria-modal="true" aria-labelledby="pg-import-title">
        <h2 id="pg-import-title" class="pg-modal-title">Import a document</h2>
        <label class="pg-modal-row">Format
          <select v-model="importFormat" aria-label="Input format">
            <option v-for="f in importFormats" :key="f.id" :value="f.id">{{ f.label }}</option>
          </select>
        </label>
        <label for="pg-import-text">Input</label>
        <textarea id="pg-import-text" ref="importInput" v-model="importText" spellcheck="false" placeholder="Paste the document here" />
        <p v-if="importError" class="pg-import-error" role="alert">{{ importError }}</p>
        <template v-if="importResult">
          <label for="pg-import-out">Carve result</label>
          <pre id="pg-import-out" class="pg-import-out" tabindex="0">{{ importResult.source || '(empty)' }}</pre>
          <ul v-if="importResult.diagnostics.length" class="pg-import-diags" aria-label="Import diagnostics">
            <li v-for="(d, i) in importResult.diagnostics" :key="i"><span class="pg-lint-sev">{{ d.severity }}</span> <code>{{ d.code }}</code> {{ d.message }}</li>
          </ul>
          <p v-else class="pg-import-clean">No import diagnostics.</p>
        </template>
        <div class="pg-modal-actions">
          <template v-if="importConfirm">
            <span class="pg-confirm-text" role="alert">Replace the current document? Ctrl+Z restores it.</span>
            <button class="pg-btn" type="button" @click="importConfirm = false">Back</button>
            <button class="pg-btn pg-btn-primary" type="button" @click="applyImport">Yes, replace</button>
          </template>
          <template v-else>
            <button class="pg-btn" type="button" @click="closeImport">Cancel</button>
            <button class="pg-btn" type="button" :disabled="!importText" @click="convertImport">Convert</button>
            <button class="pg-btn pg-btn-primary" type="button" :disabled="!importResult" @click="importConfirm = true">Replace document</button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.carve-playground {
  margin: 1rem 0;
}
.pg-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 0.6rem;
}
.pg-engines {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.pg-engines-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-2);
  margin-right: 0.2rem;
}
.pg-engine {
  font-size: 0.8rem;
  font-weight: 600;
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  cursor: pointer;
  text-decoration: none;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}
.pg-engine.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.pg-engine-link {
  color: var(--vp-c-text-2);
}
.pg-toolbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.pg-status {
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}
.pg-btn {
  font-size: 0.8rem;
  font-weight: 600;
  /* The toolbar is tight enough with four controls that a two-word label
     breaks across lines and doubles the row height. */
  white-space: nowrap;
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
/* Share button: icon only, so the toolbar keeps the one-row layout it had
   before. It is square, and the success/failure states only recolor it - a
   state that changed the button's width would shift the whole row. */
.pg-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  padding: 0.35rem 0;
}
.carve-editor-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.pg-btn[aria-pressed="true"],
.pg-icon-btn.active {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.pg-icon-btn.is-copied {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.pg-icon-btn.is-error {
  border-color: var(--vp-c-danger-1, #d64550);
  color: var(--vp-c-danger-1, #d64550);
}
/* The icon carries the outcome visually; this carries it for a screen reader. */
.pg-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
/* Why the output is not what the sender saw, if their document used raw HTML.
   Stated rather than hidden: silence would read as a rendering bug. It sits in
   the rendered pane's label row, beside what it describes, because a sentence
   in the toolbar wraps the button row onto a second line. */
.pg-split {
  display: inline-flex;
}
.pg-split > .pg-btn:first-child {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}
.pg-split > .pg-btn:last-child {
  margin-left: -1px;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}
/* Every toolbar control shares one height, whatever its content. */
.pg-engine,
.pg-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  height: 2rem;
  line-height: 1;
}
.pg-shared-note {
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}
.pg-engine:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.pg-btn-primary {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-white, #fff);
}
.pg-engine:focus-visible,
.pg-btn:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}
@media (hover: hover) {
  .pg-engine:not(:disabled):hover,
  .pg-btn:not(:disabled):not(.is-error):hover {
    border-color: var(--vp-c-brand-1);
    color: var(--vp-c-brand-1);
  }
  .pg-btn.pg-btn-primary:not(:disabled):not(.is-error):hover {
    background: var(--vp-c-brand-2);
    border-color: var(--vp-c-brand-2);
    color: var(--vp-c-white, #fff);
  }
}
/* HTML-source pane header: label on the left, live render status on the
   right. Moving the status here frees the toolbar so Import Markdown fits
   beside the icon buttons. */
.pane-label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}
.pg-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.45);
}
.pg-modal {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  width: min(640px, 100%);
  padding: 1.1rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
}
.pg-modal label {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--vp-c-text-2);
}
.pg-modal textarea {
  width: 100%;
  min-height: 240px;
  padding: 0.6rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 0.82rem;
  resize: vertical;
}
.pg-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
}
.pg-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: minmax(280px, 45vh) minmax(180px, 30vh);
  gap: 1rem;
}
.pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}
.pane-full {
  grid-column: 1 / -1;
}
.pane label {
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
  color: var(--vp-c-text-2);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
/* Scroll sync writes offsets directly. Smooth scrolling would turn every write
   into a multi-frame animation whose intermediate offsets echo back as if the
   reader had scrolled. */
textarea,
.output {
  scroll-behavior: auto;
}
textarea {
  flex: 1;
  font-family: var(--vp-font-family-mono, ui-monospace, monospace);
  font-size: 0.85rem;
  line-height: 1.5;
  padding: 0.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  resize: none;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  outline: none;
}
textarea:focus {
  border-color: var(--vp-c-brand-1);
}
.output {
  flex: 1;
  padding: 0.75rem 1rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: auto;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  line-height: 1.6;
}
/* The page's .vp-doc h2 rule draws a docs section divider; rendered output has none. */
.output :deep(h2) {
  border-top: 0;
  padding-top: 0;
}
.raw {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  overflow: auto;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-family: var(--vp-font-family-mono, ui-monospace, monospace);
  font-size: 0.78rem;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Full-screen mode: fill the viewport above the rest of the UI. */
.carve-playground.fullscreen {
  position: fixed;
  inset: 0;
  z-index: 60;
  margin: 0;
  padding: 1rem 1.25rem 1.25rem;
  background: var(--vp-c-bg);
  display: flex;
  flex-direction: column;
}
/* No page margin to pull the line numbers into at the viewport edge. */
.carve-playground.fullscreen .carve-editor-wrap :deep(.carve-editor) {
  margin-left: 0;
}
.carve-playground.fullscreen .pg-grid {
  flex: 1;
  min-height: 0;
  grid-template-rows: minmax(0, 1fr) minmax(0, 28vh);
}

.carve-playground :deep(.output > *:first-child) {
  margin-top: 0;
}
.carve-playground :deep(.output > *:last-child) {
  margin-bottom: 0;
}
.carve-playground :deep(.carve-playground-error) {
  color: var(--vp-c-danger-1, #d73a49);
  background: var(--vp-c-bg-soft);
  padding: 0.5rem;
  border-radius: 4px;
}
.carve-playground :deep(.carve-playground-note) {
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  padding: 0.5rem;
  border-radius: 4px;
}
.carve-playground :deep(.mermaid-rendered) {
  margin: 1rem 0;
  text-align: center;
}
.carve-playground :deep(.mermaid-rendered svg) {
  max-width: 100%;
  height: auto;
}
@media (max-width: 768px) {
  .pg-grid {
    grid-template-columns: 1fr;
    grid-template-rows: 320px 320px 200px;
  }
  .pane-full {
    grid-column: 1;
  }
  /* One column holds three panes: the desktop two-row split left the editor at 0px. */
  .carve-playground.fullscreen {
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .carve-playground.fullscreen .pg-grid {
    flex: none;
    grid-template-rows: minmax(240px, 55dvh) minmax(200px, 45dvh) minmax(260px, 60dvh);
  }
}

.pg-options { display: flex; flex-wrap: wrap; gap: .4rem 1rem; align-items: center; border: 1px solid var(--vp-c-divider); border-radius: 8px; margin: 0 0 .6rem; padding: .4rem .7rem .6rem; }
.pg-options legend { color: var(--vp-c-text-2); font-size: .75rem; font-weight: 600; }
.pg-options label { display: inline-flex; align-items: center; gap: .25rem; font-size: .8rem; }
.pg-options select { appearance: auto; min-width: 4.5rem; max-width: 10rem; padding: .1rem .3rem; border: 1px solid var(--vp-c-divider); border-radius: 4px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); }
.pg-options input { margin: 0; }
.pg-options input { margin: 0; }
.pg-modal-title { margin: 0; padding: 0; border: 0; font-size: 1.05rem; }
.pg-modal-row { display: flex; align-items: center; gap: .5rem; }
.pg-modal select { appearance: auto; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); padding: .2rem .4rem; }
.pg-modal textarea { min-height: 180px; }
.pg-import-out { max-height: 200px; overflow: auto; margin: 0; padding: .6rem; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg-soft); font-size: .78rem; white-space: pre-wrap; }
.pg-import-diags { max-height: 120px; overflow: auto; margin: 0; padding-left: 1rem; font-size: .78rem; }
.pg-import-clean, .pg-import-error { margin: 0; font-size: .8rem; color: var(--vp-c-text-2); }
.pg-import-error { color: var(--vp-c-danger-1, #d64550); }
.pg-confirm-text { margin-right: auto; align-self: center; font-size: .8rem; font-weight: 600; }
.pg-btn:disabled { opacity: .5; cursor: not-allowed; }
.pg-modal { max-height: calc(100vh - 2rem); overflow: auto; }
.pg-ansi { color: var(--vp-c-text-1); }
.pg-ansi :deep(.ansi-bold) { font-weight: 700; }
.pg-ansi :deep(.ansi-dim) { opacity: .7; }
.pg-ansi :deep(.ansi-italic) { font-style: italic; }
.pg-ansi :deep(.ansi-underline) { text-decoration: underline; }
.pg-ansi :deep(.ansi-strike) { text-decoration: line-through; }
.pg-ansi :deep(.ansi-inverse) { background: var(--vp-c-text-1); color: var(--vp-c-bg); }
.pg-ansi :deep(.ansi-fg-black) { color: #555; }
.pg-ansi :deep(.ansi-fg-red), .pg-ansi :deep(.ansi-fg-bright-red) { color: #d64550; }
.pg-ansi :deep(.ansi-fg-green), .pg-ansi :deep(.ansi-fg-bright-green) { color: #2f9e44; }
.pg-ansi :deep(.ansi-fg-yellow), .pg-ansi :deep(.ansi-fg-bright-yellow) { color: #b8860b; }
.pg-ansi :deep(.ansi-fg-blue), .pg-ansi :deep(.ansi-fg-bright-blue) { color: #3b6fd8; }
.pg-ansi :deep(.ansi-fg-magenta), .pg-ansi :deep(.ansi-fg-bright-magenta) { color: #b04ec9; }
.pg-ansi :deep(.ansi-fg-cyan), .pg-ansi :deep(.ansi-fg-bright-cyan) { color: #138a9e; }
.pg-ansi :deep(.ansi-fg-white), .pg-ansi :deep(.ansi-fg-bright-white), .pg-ansi :deep(.ansi-fg-bright-black) { color: var(--vp-c-text-2); }
.pg-ansi :deep([class*="ansi-bg-"]) { background: var(--vp-c-default-soft); }
.pg-select { appearance: auto; width: 8.5rem; padding-right: .4rem; }
.pg-secondary { display: contents; }
.pg-more { position: relative; display: none; }
.pg-more-menu { position: absolute; right: 0; top: calc(100% + .3rem); z-index: 20; display: flex; flex-direction: column; gap: .3rem; min-width: 11rem; padding: .4rem; border: 1px solid var(--vp-c-divider); border-radius: 10px; background: var(--vp-c-bg); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); }
.pg-more-menu > * { width: 100%; justify-content: flex-start; }
@media (max-width: 900px) {
  .pg-secondary { display: none; }
  .pg-more { display: inline-block; }
}
.pg-more-narrow { display: none; }
@media (max-width: 480px) {
  .pg-options-btn { display: none; }
  .pg-more-menu > .pg-more-narrow { display: inline-flex; }
}
.pg-pane-actions { display: inline-flex; gap: .2rem; margin-left: auto; }
.pg-status + .pg-pane-actions { margin-left: 0; }
.pg-pane-btn { display: inline-flex; align-items: center; justify-content: center; width: 1.6rem; height: 1.6rem; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg-soft); color: var(--vp-c-text-2); cursor: pointer; }
.pg-pane-btn:focus-visible { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }
.pg-diff { display: flex; flex-direction: column; gap: .4rem; }
.pg-diff-lines { display: flex; flex-direction: column; }
.pg-diff-lines > div { display: flex; gap: .5rem; white-space: pre-wrap; padding: 0 .3rem; }
.pg-diff-sign { flex: none; width: 1ch; user-select: none; }
.pg-diff-add { background: rgba(46, 160, 67, .16); color: var(--vp-c-text-1); }
.pg-diff-del { background: rgba(248, 81, 73, .16); color: var(--vp-c-text-1); }
.pg-diff-skip { color: var(--vp-c-text-3); font-style: italic; }
.pg-diff-count-add { color: #2f9e44; }
.pg-diff-count-del { color: #d64550; }
.pg-btn-small { height: 1.6rem; padding: 0 .55rem; font-size: .72rem; }
.pg-lint { display: flex; flex-direction: column; gap: .4rem; white-space: normal; }
.pg-lint-empty { margin: 0; }
.pg-lint-head { display: flex; align-items: center; gap: .75rem; font-family: var(--vp-font-family-base); font-weight: 600; }
.pg-lint-head > button { margin-left: auto; }
.pg-lint-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .2rem; }
.pg-lint-list li { display: flex; align-items: center; gap: .4rem; }
.pg-lint-item { flex: 1; display: grid; grid-template-columns: 4.5rem minmax(8rem, max-content) 1fr auto; gap: .6rem; align-items: baseline; min-width: 0; padding: .3rem .45rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--vp-c-text-1); font: inherit; text-align: left; cursor: pointer; }
.pg-lint-item:focus-visible { border-color: var(--vp-c-brand-1); background: var(--vp-c-bg); }
.pg-lint-sev { font-weight: 700; text-transform: uppercase; font-size: .68rem; }
.pg-sev-error .pg-lint-sev { color: var(--vp-c-danger-1, #d64550); }
.pg-sev-warning .pg-lint-sev { color: var(--vp-c-warning-1, #b8860b); }
.pg-sev-hint .pg-lint-sev, .pg-sev-info .pg-lint-sev { color: var(--vp-c-text-2); }
.pg-lint-code { font-size: .72rem; overflow-wrap: anywhere; }
.pg-lint-msg { min-width: 0; overflow-wrap: anywhere; }
.pg-lint-pos { font-variant-numeric: tabular-nums; color: var(--vp-c-text-2); }
@media (max-width: 640px) {
  .pg-lint-item { grid-template-columns: auto 1fr auto; }
  .pg-lint-msg { grid-column: 1 / -1; }
}
.pg-output-tabs { display: flex; flex-wrap: wrap; gap: .25rem; }
.pg-output-tab { padding: .18rem .4rem; border: 1px solid transparent; border-radius: 5px; background: transparent; color: var(--vp-c-text-2); font: 600 .72rem/1.2 var(--vp-font-family-base); cursor: pointer; }
.pg-output-tab[aria-pressed="true"] { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
@media (hover: hover) {
  .pg-pane-btn:hover { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }
  .pg-lint-item:hover { border-color: var(--vp-c-brand-1); background: var(--vp-c-bg); }
  .pg-output-tab:hover { color: var(--vp-c-brand-1); }
}
</style>
