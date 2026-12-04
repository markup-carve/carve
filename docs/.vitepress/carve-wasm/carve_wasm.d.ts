/* tslint:disable */
/* eslint-disable */

/**
 * The standard extensions the `extensions` option enables by name (C2-X-039).
 * Host extensions take host code, which the JSON boundary has no form for.
 */
export function extensions(): any;

export function format(source: string, options?: any | null): string;

/**
 * Render source to HTML. The engine's 0.2 default refuses raw HTML.
 */
export function render(source: string, options?: any | null): string;

export function toAnsi(source: string): string;

export function toAnsiWithOptions(source: string, options?: any | null): string;

export function toCarve(source: string): string;

export function toCarveWithOptions(source: string, options?: any | null): string;

export function toHtml(source: string): string;

export function toHtmlWithOptions(source: string, options?: any | null): string;

export function toMarkdown(source: string): string;

export function toMarkdownWithOptions(source: string, options?: any | null): string;

export function toPlainText(source: string): string;

export function toPlainTextWithOptions(source: string, options?: any | null): string;

export function version(): string;

/**
 * Route every output target through the 0.2 writer registry.
 */
export function write(tree: any, target: string, options?: any | null): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly extensions: () => [number, number, number];
    readonly format: (a: number, b: number, c: number) => [number, number, number, number];
    readonly render: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toAnsi: (a: number, b: number) => [number, number, number, number];
    readonly toAnsiWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toCarve: (a: number, b: number) => [number, number, number, number];
    readonly toCarveWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toHtml: (a: number, b: number) => [number, number, number, number];
    readonly toHtmlWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toMarkdown: (a: number, b: number) => [number, number, number, number];
    readonly toMarkdownWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly toPlainText: (a: number, b: number) => [number, number, number, number];
    readonly toPlainTextWithOptions: (a: number, b: number, c: number) => [number, number, number, number];
    readonly version: () => [number, number];
    readonly write: (a: any, b: number, c: number, d: number) => [number, number, number, number];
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
