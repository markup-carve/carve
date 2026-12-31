/* tslint:disable */
/* eslint-disable */

/** A host renderer: one function for both channels, or one per channel. */
export type HostRenderer =
| ((node: any) => string)
| { interactive?: (node: any) => string; static?: (node: any) => string; version?: string };
/** `mode` for `carve.tabs` and `carve.codeGroup`, the others for `carve.smartQuotes`. */
export interface StandardRendererOptions {
    mode?: string;
    locale?: string;
    openDoubleQuote?: string;
    closeDoubleQuote?: string;
    openSingleQuote?: string;
    closeSingleQuote?: string;
}
export interface HostRenderOptions {
    [option: string]: unknown;
    renderers?: Record<string, "standard" | { standard: StandardRendererOptions } | HostRenderer>;
    transforms?: Array<(tree: any) => any>;
}
export interface HostRenderResult {
    html: string;
    diagnostics: any[];
    suppressedDiagnostics: number;
}
export function toHtmlWithRenderers(source: string, options?: HostRenderOptions | null): HostRenderResult;



export interface ProseMirrorMappingEntry {
    as: "span" | "div";
    class: string;
    attributes?: string[];
    content?: boolean;
    carve?: boolean;
}
export interface ProseMirrorOptions {
    urlPolicy?: { deny: string[] } | { allow: string[] };
    mapping?: {
        nodes?: Record<string, ProseMirrorMappingEntry>;
        marks?: Record<string, ProseMirrorMappingEntry>;
    };
}
export interface ProseMirrorResult {
    /** The ProseMirror `doc` node. */
    doc: object;
    /** The same, as JSON text. */
    json: string;
    /** The denied destinations kept out of the editor's attributes. */
    blanked: string[];
}
export interface ProseMirrorImport {
    tree: object;
    origins: (number | null)[];
    pointers: Record<string, string>;
    ignored: { path: string; type: string; attribute: string; value: unknown }[];
}



export type IncludeRegionMode = "carve" | "code";
/** 1-based inclusive content lines; an empty region has `end === start - 1`. */
export interface IncludeRegion {
    start: number;
    end: number;
}
export interface IncludeRegionError extends Error {
    name: "IncludeRegionError";
    rule: "include-region-invalid";
}



/**
 * A parser snapshot retained between editor updates. Call `free()` when done.
 */
export class ParserSession {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Apply byte edits; a rejected edit leaves the session unchanged.
     */
    edit(changes: string): string;
    constructor(source: string);
    /**
     * The current result, with byte ranges and parser-work counters.
     */
    snapshot(): string;
}

export function applySourcePatch(source: string, patch: any): string;

/**
 * Pass a 0.2 request to the Rust engine and return its JSON response unchanged.
 * This supports every engine call, including future calls at a newer pin.
 */
export function call(request: string): string;

export function createSourcePatch(source: string, replacement: string, kind: string, code: string): any;

export function decodeTree(tree_json: string): any;

export function encodeTree(tree: any): string;

/**
 * The standard extensions the `extensions` option enables by name (C2-X-039).
 * Host extensions take host code, which the JSON boundary has no form for.
 */
export function extensions(): any;

export function format(source: string, options?: any | null): string;

export function formatWithDiagnostics(source: string, options?: any | null): any;

/**
 * The 0.2 tree of a ProseMirror document (the editor's `getJSON()`, as an
 * object or JSON text). A node or mark with no Carve node throws.
 */
export function fromProseMirror(doc: string | object, options?: any | null): any;

/**
 * `fromProseMirror` with the report: `{ tree, origins, pointers, ignored }`.
 * `origins` gives, per top-level block, the index of the loaded block it
 * came from (`null` for one the editor added); `pointers` maps a tree path
 * to the JSON pointer of its editor node; `ignored` lists the attributes the
 * save did not read.
 */
export function fromProseMirrorWithReport(doc: string | object, options?: any | null): ProseMirrorImport;

export function importDocument(source: string, format: string, options?: any | null): any;

export function includeDependencies(tree: any, file?: string | null): any;

export function lint(source: string, options?: any | null): any;

export function migrateTree(tree: any): any;

/**
 * Parse source to a 0.2 tree.
 */
export function parse(source: string, options?: any | null): any;

/**
 * Parse a document and keep what a later `reparse` needs. Returns JSON:
 * `{ source, document, sourceLayout, changedSource, reusedPreviousTree,
 * parsedSourceBytes }`.
 */
export function parseSnapshot(source: string): string;

export function parseWithDiagnostics(source: string, options?: any | null): any;

export function parseWithLayout(source: string, options?: any | null): any;

/**
 * The canonical Carve source of a ProseMirror document.
 */
export function proseMirrorToCarve(doc: string | object, options?: any | null): string;

/**
 * Render source to HTML. The engine's 0.2 default refuses raw HTML.
 */
export function render(source: string, options?: any | null): string;

export function renderTree(tree: any, options?: any | null): string;

export function renderWithDiagnostics(source: string, options?: any | null): any;

/**
 * Re-parse `source` with `changes` applied. Offsets are UTF-8 bytes; a
 * malformed change throws a `TypeError`.
 */
export function reparse(source: string, changes: string): string;

/**
 * The 1-based inclusive content lines `{ start, end }` of `@region:name` with
 * the engine's marker rules. `mode` is `"carve"` or `"code"`, which also reads
 * the source-comment markers. An empty region has `end === start - 1`. A
 * missing region or a malformed or unmatched marker throws an
 * `IncludeRegionError` whose `rule` is `include-region-invalid`.
 */
export function selectIncludeRegion(source: string, name: string, mode: IncludeRegionMode): IncludeRegion;

export function toAnsi(source: string): string;

export function toAnsiWithOptions(source: string, options?: any | null): string;

export function toCarve(source: string): string;

export function toCarvePatch(source: string): any;

export function toCarveWithOptions(source: string, options?: any | null): string;

export function toHtml(source: string): string;

export function toHtmlWithOptions(source: string, options?: any | null): string;

export function toMarkdown(source: string): string;

export function toMarkdownWithOptions(source: string, options?: any | null): string;

export function toPlainText(source: string): string;

export function toPlainTextWithOptions(source: string, options?: any | null): string;

/**
 * The ProseMirror document of Carve source or a 0.2 tree:
 * `{ doc, json, blanked }`. `doc` goes to the editor's `setContent()`;
 * `blanked` lists the denied link and image destinations kept out of the
 * editor's attributes. `options`: `urlPolicy` and `mapping`.
 */
export function toProseMirror(input: string | object, options?: any | null): ProseMirrorResult;

export function version(): string;

/**
 * Route every output target through the 0.2 writer registry.
 */
export function write(tree: any, target: string, options?: any | null): string;

export function writeWithDiagnostics(tree: any, target: string, options?: any | null): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly toHtmlWithRenderers: (a: number, b: number, c: number) => [number, number, number];
    readonly applySourcePatch: (a: number, b: number, c: any) => [number, number, number, number];
    readonly call: (a: number, b: number) => [number, number];
    readonly createSourcePatch: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly decodeTree: (a: number, b: number) => [number, number, number];
    readonly encodeTree: (a: any) => [number, number, number, number];
    readonly extensions: () => [number, number, number];
    readonly format: (a: number, b: number, c: number) => [number, number, number, number];
    readonly formatWithDiagnostics: (a: number, b: number, c: number) => [number, number, number];
    readonly importDocument: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly includeDependencies: (a: any, b: number, c: number) => [number, number, number];
    readonly lint: (a: number, b: number, c: number) => [number, number, number];
    readonly migrateTree: (a: any) => [number, number, number];
    readonly parse: (a: number, b: number, c: number) => [number, number, number];
    readonly parseWithDiagnostics: (a: number, b: number, c: number) => [number, number, number];
    readonly parseWithLayout: (a: number, b: number, c: number) => [number, number, number];
    readonly render: (a: number, b: number, c: number) => [number, number, number, number];
    readonly renderTree: (a: any, b: number) => [number, number, number, number];
    readonly renderWithDiagnostics: (a: number, b: number, c: number) => [number, number, number];
    readonly selectIncludeRegion: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly toAnsi: (a: number, b: number) => [number, number, number, number];
    readonly toAnsiWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toCarve: (a: number, b: number) => [number, number, number, number];
    readonly toCarvePatch: (a: number, b: number) => [number, number, number];
    readonly toCarveWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toHtml: (a: number, b: number) => [number, number, number, number];
    readonly toHtmlWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toMarkdown: (a: number, b: number) => [number, number, number, number];
    readonly toMarkdownWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toPlainText: (a: number, b: number) => [number, number, number, number];
    readonly toPlainTextWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly version: () => [number, number];
    readonly write: (a: any, b: number, c: number, d: number) => [number, number, number, number];
    readonly writeWithDiagnostics: (a: any, b: number, c: number, d: number) => [number, number, number];
    readonly fromProseMirror: (a: any, b: number) => [number, number, number];
    readonly fromProseMirrorWithReport: (a: any, b: number) => [number, number, number];
    readonly proseMirrorToCarve: (a: any, b: number) => [number, number, number, number];
    readonly toProseMirror: (a: any, b: number) => [number, number, number];
    readonly __wbg_parsersession_free: (a: number, b: number) => void;
    readonly parseSnapshot: (a: number, b: number) => [number, number, number, number];
    readonly parsersession_edit: (a: number, b: number, c: number) => [number, number, number, number];
    readonly parsersession_new: (a: number, b: number) => [number, number, number];
    readonly parsersession_snapshot: (a: number) => [number, number, number, number];
    readonly reparse: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
