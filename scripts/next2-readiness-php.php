<?php

declare(strict_types=1);

use MarkupCarve\Carve2\Carve2;
use MarkupCarve\Carve2\Extension;
use MarkupCarve\Carve2\Extension\DocumentTransform;
use MarkupCarve\Carve2\Extension\Tabs;
use MarkupCarve\Carve2\Json\TreeEncoder;
use MarkupCarve\Carve2\Json\TreeReader;
use MarkupCarve\Carve2\Node;
use MarkupCarve\Carve2\Snippet\Expander as SnippetExpander;

function withoutSourcePositions(array $value): array
{
    $result = [];
    foreach ($value as $key => $child) {
        if (in_array($key, ['pos', 'segments', 'srcByteLength'], true)) continue;
        $result[$key] = is_array($child) ? withoutSourcePositions($child) : $child;
    }
    return $result;
}

$engine = getenv('CARVE_PHP_DIR');
if (!$engine || !is_file($engine . '/vendor/autoload.php')) {
    fwrite(STDERR, "CARVE_PHP_DIR must be an installed next2 checkout\n");
    exit(2);
}
require $engine . '/vendor/autoload.php';
require __DIR__ . '/lib/readiness-php-export-options.php';
require __DIR__ . '/lib/readiness-php-output.php';
// carve-php next2 moved the 0.2 engine to the package root as MarkupCarve\Carve (carve-php#5248).
if (!class_exists(Carve2::class)) {
    spl_autoload_register(static function (string $class): void {
        if (str_starts_with($class, 'MarkupCarve\\Carve2\\')) {
            $target = 'MarkupCarve\\Carve\\' . substr($class, strlen('MarkupCarve\\Carve2\\'));
            if ($target === 'MarkupCarve\\Carve\\Carve2') {
                // The typed carve-php facade (carve-php#6658) keeps the array and engine-tree calls on `Engine`.
                $target = class_exists('MarkupCarve\\Carve\\Engine') ? 'MarkupCarve\\Carve\\Engine' : 'MarkupCarve\\Carve\\Carve';
            }
            if (class_exists($target)) {
                class_alias($target, $class);
            }
        }
    });
}
// The typed carve-php facade, beside the engine-tree calls `Carve2` names on carve-php 0.2.1.
const TYPED_CARVE = 'MarkupCarve\\Carve\\Carve';
// A parameter type does not autoload, so the alias the callbacks below declare must exist before they run.
class_exists(Node::class);

function optionsOf(array $case): array
{
    $options = $case['options'] ?? [];
    $options['documentTransforms'] = [];
    if (isset($case['files'])) {
        $files = $case['files'];
        $options['includes'] = ($options['includes'] ?? []) + ['resolver' => static function (array $request) use ($files): array {
            $file = $files[$request['path']] ?? null;
            if ($file === null) {
                return ['error' => 'not-found'];
            }
            if (isset($file['error'])) {
                return ['error' => $file['error']];
            }
            return ['text' => is_string($file) ? $file : ($file['text'] ?? hex2bin(str_replace(' ', '', $file['bytes'] ?? ''))), 'id' => $request['path']];
        }];
    }
    if (in_array('carve.tabs', $options['extensions'] ?? [], true)) {
        $renderer = $options['renderers']['carve.tabs'] ?? null;
        $standard = $renderer === 'standard' || is_array($renderer) && isset($renderer['standard']);
        $mode = is_array($renderer) ? ($renderer['standard']['mode'] ?? 'css') : 'css';
        // carve-php 0.2.1 (carve-php#6886) replaced Tabs::extensions() with Tabs::bundle(?TabsMode); carve 8042
        // made the mode required, with the renderer inside the bundle and withoutRenderers() for the fallback.
        // The other extensions and renderers of the case stay beside the tabs bundle (CC-3545).
        $others = array_filter($options['extensions'], static fn (mixed $name): bool => !in_array($name, ['carve.tabs', 'carve.tab'], true));
        $tabs = match (true) {
            !method_exists(Tabs::class, 'bundle') => Tabs::extensions($standard, $mode),
            (new ReflectionParameter([Tabs::class, 'bundle'], 0))->allowsNull()
                => Tabs::bundle($standard ? Extension\TabsMode::from($mode) : null)->definitions(),
            $standard => Tabs::bundle(Extension\TabsMode::from($mode))->definitions(),
            default => Tabs::bundle()->withoutRenderers()->definitions(),
        };
        $options['extensions'] = [...$tabs, ...array_values($others)];
        unset($options['renderers']['carve.tabs']);
    }
    // Standard extensions outside data/extensions.json, by the name an engine selects them with (see the JS runner).
    $named = [
        'carve.listTable' => static fn () => Extension\ListTable::bundle(),
        'carve.semanticSpan' => static fn () => Extension\SemanticSpan::bundle(),
        'carve.codeCallouts' => static fn () => Extension\CodeCallouts::bundle(),
        'carve.tableChart' => static fn () => Extension\TableChart::bundle(),
        'carve.fencedRender.d2' => static fn () => Extension\FencedRender::d2(),
        'carve.fencedRender.graphviz' => static fn () => Extension\FencedRender::graphviz(),
        'carve.fencedRender.dot' => static fn () => Extension\FencedRender::graphviz(),
        'carve.fencedRender.wavedrom' => static fn () => Extension\FencedRender::wavedrom(),
        'carve.fencedRender.abc' => static fn () => Extension\FencedRender::abc(),
        'carve.fencedRender.plantuml' => static fn () => Extension\FencedRender::plantuml(),
        'carve.fencedRender.puml' => static fn () => Extension\FencedRender::plantuml(),
        'carve.fencedRender.vega-lite' => static fn () => Extension\FencedRender::vegaLite(),
        'carve.fencedRender.chart' => static fn () => Extension\FencedRender::chart(),
        'carve.externalLinks' => static fn () => Extension\Navigation::externalLinks(),
        'carve.headingNumbers' => static fn () => Extension\Navigation::headingNumbers(),
        'carve.toc' => static fn () => Extension\Navigation::tableOfContents(),
        'carve.tocPlacement' => static fn () => Extension\Navigation::tocPlacement(),
    ];
    $extensions = [];
    foreach ($options['extensions'] ?? [] as $extension) {
        if (!is_string($extension) || !isset($named[$extension])) {
            $extensions[] = $extension;
            continue;
        }
        $made = $named[$extension]();
        // A transform-only extension is one definition, not a bundle.
        // Its renderer is the `renderers` entry (C2-X-052), so `standard` goes through to the engine.
        if (!method_exists($made, 'definitions')) {
            $extensions[] = $made;
            continue;
        }
        // carve-php 0.2.1 (carve-php#6886) returns those as a one-definition bundle with no renderer.
        $rendered = array_filter($made->definitions(), static fn (object $d): bool => $d->renderer !== null || $d->buildTimeRenderer !== null);
        if ($rendered === [] && $made->transforms() === []) {
            array_push($extensions, ...$made->definitions());
            continue;
        }
        $withRenderers = ($options['renderers'][$extension] ?? null) === 'standard';
        unset($options['renderers'][$extension]);
        array_push($extensions, ...($withRenderers ? $made : $made->withoutRenderers())->definitions());
        array_push($options['documentTransforms'], ...$made->transforms());
    }
    if (isset($options['extensions'])) {
        $options['extensions'] = $extensions;
    }
    if (($options['renderers'] ?? null) === []) {
        unset($options['renderers']);
    }
    // The harness function of conformance/README.md ("Options").
    if (is_array($options['codeBlockRenderer'] ?? null)) {
        $spec = $options['codeBlockRenderer'];
        $options['codeBlockRenderer'] = static function (object $node, string $default) use ($spec): mixed {
            $syntax = $node instanceof Node ? ($node->f['syntax'] ?? null) : $node->syntax;
            $result = $spec['result'] ?? null;
            if ((array_key_exists('syntax', $spec) && $syntax !== $spec['syntax']) || $result === null) {
                return null;
            }
            if (!is_string($result)) {
                return $result;
            }
            return preg_replace_callback(
                '/\{default\}|\{syntax\}/',
                static fn (array $m): string => $m[0] === '{default}' ? $default : (is_string($syntax) ? $syntax : ''),
                $result,
            );
        };
    }
    return $options;
}

/**
 * conformance/schema.json `host.documentTransforms`: insert after a pointer, set a heading level or a text value.
 * Where the engine types document transforms (`ViewTransform`, carve-php#6658 stage X2) the steps rebuild the readonly
 * view by path copies, so every node they do not touch stays the object the engine handed out and keeps its marks
 * (authored snippet nodes). An older engine gets callbacks that edit its native view in place.
 */
function hostTransforms(array $host): array
{
    $readonly = interface_exists('MarkupCarve\\Carve\\Extension\\ViewTransform');

    return array_map(static function (array $entry) use ($readonly): DocumentTransform {
        return new DocumentTransform($entry['name'], $readonly ? readonlyHostTransform($entry) : nativeHostTransform($entry));
    }, $host['documentTransforms'] ?? []);
}

function readonlyHostTransform(array $entry): Closure
{
    return static function (object $view) use ($entry): object {
        $steps = explode('/', substr($entry['after'], 1));
        $index = (int)array_pop($steps);
        $field = array_pop($steps);
        if ($field !== 'children') {
            throw new UnexpectedValueException('a host transform edits a children list');
        }

        return readonlyAt($view, $steps, static function (object $parent) use ($entry, $index): object {
            $children = $parent->children;
            if (isset($entry['setLevel'])) {
                $children[$index] = $children[$index]->withLevel($entry['setLevel']);
            } elseif (isset($entry['setValue'])) {
                $children[$index] = $children[$index]->withValue($entry['setValue']);
            } else {
                $insert = $entry['insert'];
                unset($insert['slots']);
                array_splice($children, $index + 1, 0, [MarkupCarve\Carve\Json\TypedTree::fromEncoded($insert)]);
            }

            return $parent->withChildren($children);
        });
    };
}

/**
 * The readonly node the pointer steps name, edited by `$edit`, with every node above it copied.
 */
function readonlyAt(object $node, array $steps, Closure $edit): object
{
    if ($steps === []) {
        return $edit($node);
    }
    $field = array_shift($steps);
    $at = (int)array_shift($steps);
    if ($field !== 'children') {
        throw new UnexpectedValueException('a host transform edits a children list');
    }
    $children = $node->children;
    $children[$at] = readonlyAt($children[$at], $steps, $edit);

    return $node->withChildren($children);
}

function nativeHostTransform(array $entry): Closure
{
    return static function (Node $view) use ($entry): Node {
        $steps = explode('/', substr($entry['after'], 1));
        $index = (int)array_pop($steps);
        $list = &nativeList($view, $steps);
        if (isset($entry['setLevel'])) {
            $list[$index]->f['level'] = $entry['setLevel'];
        } elseif (isset($entry['setValue'])) {
            $list[$index]->f['value'] = $entry['setValue'];
        } else {
            // The insert is read inside a copy of the whole view, so its context and the declarations hold.
            $tree = (new TreeEncoder())->encode($view, null);
            $at = &$tree;
            foreach ($steps as $step) {
                $at = &$at[$step];
            }
            array_splice($at, $index + 1, 0, [$entry['insert']]);
            unset($at);
            $read = TreeReader::read(json_encode($tree, JSON_THROW_ON_ERROR));
            $readList = &nativeList($read, $steps);
            array_splice($list, $index + 1, 0, [$readList[$index + 1]]);
            unset($readList);
        }
        unset($list);

        return $view;
    };
}

/**
 * The list of the native tree that a pointer's steps name: `children` and fields of a node, keys of a field value.
 */
function &nativeList($root, array $steps): array
{
    $at = $root;
    $ref = null;
    foreach ($steps as $step) {
        if (is_object($at)) {
            if ($step === 'children') {
                $ref = &$at->children;
            } else {
                $ref = &$at->f[$step];
            }
        } else {
            $ref = &$ref[ctype_digit($step) ? (int)$step : $step];
        }
        $at = $ref;
    }

    return $ref;
}

/**
 * The JSON shape of each entry: `jsonSerialize()` from carve-php 0.2.1 (carve-php#6884), `toArray()` before.
 */
function findings(array $items): array
{
    return array_map(static function ($d): array {
        return $d instanceof JsonSerializable ? $d->jsonSerialize() : $d->toArray();
    }, $items);
}

/**
 * The imported tree as decoded JSON: `treeArray()` or the `document` field of earlier engines, else the typed tree of
 * carve-php 0.2.1 (carve-php#6887), encoded.
 */
function importTree(object $result): array
{
    if (method_exists($result, 'treeArray')) {
        return $result->treeArray();
    }
    if (property_exists($result, 'document')) {
        return $result->document;
    }

    return json_decode(\MarkupCarve\Carve\Carve::encodeTree($result->tree), true, 100000, JSON_THROW_ON_ERROR);
}

function suppressedOf(object $result): ?int
{
    return property_exists($result, 'suppressedDiagnostics') ? $result->suppressedDiagnostics : null;
}

function parseOptions(array $options): array
{
    return array_intersect_key($options, array_flip(['includes', 'extensions', 'headingIds', 'positions']));
}

function lintOptions(array $options): array
{
    return array_intersect_key($options, array_flip(['includes', 'extensions', 'rules', 'platforms', 'headingIds']));
}

/** A conformance case's catalog names as public extension registrations. */
function typedExportExtensions(array $extensions): array
{
    $names = [
        'carve.autolink' => Extension\Name::Autolink,
        'carve.cite' => Extension\Name::Citations,
        'carve.codeGroup' => Extension\Name::CodeGroup,
        'carve.colorSwatch' => Extension\Name::ColorSwatch,
        'carve.details' => Extension\Name::Details,
        'carve.fencedRender.mermaid' => Extension\Name::Mermaid,
        'carve.glossary' => Extension\Name::Glossary,
        'carve.headingPermalinks' => Extension\Name::HeadingPermalinks,
        'carve.headingReference' => Extension\Name::HeadingReference,
        'carve.imgFence.image' => Extension\ImgFence::definition('image'),
        'carve.imgFence.img' => Extension\ImgFence::definition('img'),
        'carve.index' => Extension\Name::Index,
        'carve.indexTerm' => Extension\IndexTerms::markerDefinition()->withoutRenderers(),
        'carve.mathBlock' => Extension\Name::MathBlock,
        'carve.spoiler' => Extension\Name::Spoiler,
        'carve.spoilerBlock' => Extension\Name::Spoiler,
        'carve.smartQuotes' => Extension\Name::SmartQuotes,
        'carve.tab' => Extension\Tabs::bundle()->definitions()[0],
        'carve.tabNormalize' => Extension\Name::TabNormalize,
        'carve.term' => Extension\Glossary::termDefinition()->withoutRenderers(),
        'carve.wiki' => Extension\Name::Wikilinks,
    ];
    $result = [];
    $fromCatalog = [];
    foreach ($extensions as $entry) {
        if (!is_string($entry) || !isset($names[$entry])) {
            $result[] = $entry;
            continue;
        }
        $registration = $names[$entry];
        $definitions = $registration instanceof Extension\Name
            ? $registration->create()->withoutRenderers()->definitions()
            : [$registration];
        foreach ($definitions as $definition) {
            if (!isset($fromCatalog[$definition->name])) {
                $fromCatalog[$definition->name] = true;
                $result[] = $definition;
            }
        }
    }
    return $result;
}

/** Refuse an option the selected public export does not read before constructing its typed value. */
function assertExportOptions(array $options, string $target): void
{
    $common = ['smartTypography', 'strictLosses', 'maxLosses', 'urlPolicy', 'extensions', 'profile'];
    foreach (array_keys($options) as $name) {
        if ($name === 'documentTransforms' || $name === 'useColors' && $target === 'ansi'
            || $name === 'roundtrip' && $target === 'markdown') {
            continue;
        }
        if ($name === 'headingShift' && $target !== 'markdown') {
            throw new \MarkupCarve\Carve\CarveOptionError('headingShift', 'not read by the ' . $target . ' export',
                \MarkupCarve\Carve\OptionErrorReason::UnreadOption);
        }
        if (!in_array($name, [...$common, ...($target === 'markdown' ? ['headingShift', 'social'] : [])], true)) {
            throw new \MarkupCarve\Carve\CarveOptionError($name, 'unknown option', \MarkupCarve\Carve\OptionErrorReason::UnknownOption);
        }
    }
}

/** Convert the conformance case's JSON option values to the public typed option values. */
function typedExportOptions(array $options): \MarkupCarve\Carve\Options|\MarkupCarve\Carve\Generated\Options
{
    unset($options['documentTransforms'], $options['positions'], $options['useColors']);
    foreach ([
        'adapter' => typedOptionClass('Adapter'),
        'headingIds' => typedOptionClass('HeadingIds'),
        'mode' => typedOptionClass('RenderMode'),
        'profile' => typedOptionClass('RenderProfile'),
        'softBreak' => typedOptionClass('SoftBreak'),
    ] as $key => $type) {
        if (isset($options[$key]) && is_string($options[$key])) {
            $options[$key] = $type::tryFrom($options[$key])
                ?? throw new \MarkupCarve\Carve\CarveOptionError($key, 'bad value');
        }
    }
    if (isset($options['extensions']) && is_array($options['extensions'])) {
        $options['extensions'] = typedExportExtensions($options['extensions']);
    }
    if (isset($options['urlPolicy']) && is_array($options['urlPolicy'])) {
        $type = typedOptionClass('UrlPolicy');
        $options['urlPolicy'] = new $type(...$options['urlPolicy']);
    }
    if (isset($options['social']) && is_array($options['social'])) {
        if (array_key_exists('context', $options['social'])) {
            $options['social']['context'] = new \MarkupCarve\Carve\Ast\Value\JsonValue(json_encode($options['social']['context'], JSON_THROW_ON_ERROR));
        }
        $type = typedOptionClass('Social');
        $options['social'] = new $type(...$options['social']);
    }
    if (isset($options['includes']) && is_array($options['includes'])) {
        $config = $options['includes'];
        $resolver = $config['resolver'];
        $config['resolver'] = static function (\MarkupCarve\Carve\Include\IncludeRequest $request) use ($resolver): \MarkupCarve\Carve\Include\IncludeResponse {
            $answer = $resolver(['path' => $request->path, 'budget' => $request->budget, 'from' => $request->from, 'section' => $request->section]);
            return new \MarkupCarve\Carve\Include\IncludeResponse(
                $answer['text'] ?? null,
                $answer['id'] ?? null,
                isset($answer['error']) ? \MarkupCarve\Carve\Include\IncludeFailure::from($answer['error']) : null,
            );
        };
        $type = typedOptionClass('Includes');
        $options['includes'] = new $type(...$config);
    }
    $type = finalTypedOptions() ? \MarkupCarve\Carve\Options::class : \MarkupCarve\Carve\Generated\Options::class;
    return new $type(...$options);
}

/**
 * The public exporters changed from engine trees and array options in 0.2.0 to readonly trees and typed options.
 * Keep both released APIs in the readiness worker without calling the internal Exports implementation.
 */
function exportCase(string $source, array $case, array $options): array
{
    $exporters = [
        'markdown' => 'MarkupCarve\\Carve\\Export\\MarkdownExporter',
        'plain' => 'MarkupCarve\\Carve\\Export\\PlainTextExporter',
        'ansi' => 'MarkupCarve\\Carve\\Export\\AnsiExporter',
    ];
    $target = $case['to'] ?? '';
    $exporterClass = $exporters[$target] ?? null;
    if ($exporterClass === null || !class_exists($exporterClass)) {
        return ['unsupported' => 'export to ' . ($case['to'] ?? '?') . ' is not offered'];
    }

    // The parse alone reads the files of the case.
    $exportOptions = isset($case['files']) ? array_diff_key($options, ['includes' => true]) : $options;
    if (finalTypedOptions() || class_exists(\MarkupCarve\Carve\Generated\Options::class)) {
        $api = TYPED_CARVE;
        validateExportParseValues(parseOptions($options));
        $tree = $api::parse($source, typedExportOptions(parseOptions($options)));
        $options = $exportOptions;
        $colors = array_key_exists('useColors', $options) ? $options['useColors'] : true;
        if ($target === 'ansi' && !is_bool($colors)) {
            throw new \MarkupCarve\Carve\CarveOptionError('useColors', 'not a boolean');
        }
        assertExportOptions($options, $target);
        validateExportValues($options);
        $exporter = $target === 'ansi' ? new $exporterClass($colors) : new $exporterClass();
        $result = $exporter->export($tree, typedExportOptions($options));
    } else {
        $tree = Carve2::parse($source, parseOptions($options));
        $result = (new $exporterClass())->export($tree, $exportOptions);
    }

    return ['output' => $result->output, 'diagnostics' => findings($result->diagnostics)];
}

/**
 * Render and layout cases that ask the public call, which places a finding of an included selection in its file
 * (C2-N-020). A case with any other option stays on the array call: it reads or refuses the option by name, and it runs
 * the transforms of a named extension, which the typed definitions do not carry.
 */
function publicIncludeCall(array $case, array $options): bool
{
    return isset($case['files']) && finalTypedOptions()
        && array_diff(array_keys($options), ['includes', 'headingIds']) === [];
}

function publicIncludeResult(string $call, string $source, array $options): object
{
    validateExportParseValues($options);

    return (TYPED_CARVE)::$call($source, typedExportOptions($options));
}

function positionlessTree(string $source): \MarkupCarve\Carve\Node
{
    $tree = json_decode(Carve2::encodeTree(Carve2::parse($source)), true, 4096, JSON_THROW_ON_ERROR);

    return Carve2::decodeTree(json_encode(withoutPositions($tree), JSON_THROW_ON_ERROR));
}

function withoutPositions(array $node): array
{
    unset($node['pos']);
    foreach ($node as $key => $value) {
        if (is_array($value)) {
            $node[$key] = withoutPositions($value);
        }
    }

    return $node;
}

/**
 * Whether the typed carve-php facade (carve-php#6658) offers the tree patch calls on its readonly `Document`.
 */
function typedTreePatch(): bool
{
    static $typed = null;
    if ($typed === null) {
        $typed = false;
        if (method_exists(TYPED_CARVE, 'applyPatch') && class_exists('MarkupCarve\\Carve\\Json\\PatchOperationReader')) {
            $type = (new ReflectionMethod(TYPED_CARVE, 'applyPatch'))->getParameters()[0]->getType();
            $typed = $type instanceof ReflectionNamedType && in_array($type->getName(), [
                \MarkupCarve\Carve\Ast\Generated\Document::class,
                \MarkupCarve\Carve\Ast\Node\Document::class,
            ], true);
        }
    }

    return $typed;
}

/**
 * Fingerprint, diff and patch cases (C2-T-043 to C2-T-046) on the typed facade: readonly trees, and the patch read
 * from its JSON text with `PatchOperationReader`.
 */
function typedTreeCase(string $kind, string $source, array $case): array
{
    $typed = TYPED_CARVE;
    $tree = static function (string $source) use ($typed): object {
        $json = json_decode($typed::encodeTree($typed::parse($source)), true, 4096, JSON_THROW_ON_ERROR);

        return $typed::decodeTree(json_encode(withoutPositions($json), JSON_THROW_ON_ERROR));
    };
    switch ($kind) {
        case 'fingerprint':
            if (isset($case['json'])) {
                return ['fingerprint' => $typed::treeFingerprint($typed::decodeTree($case['json']))];
            }

            return ['fingerprint' => ($case['of'] ?? null) === 'tree'
                ? $typed::treeFingerprint($tree($source))
                : $typed::sourceFingerprint($source)];
        case 'diff':
            $before = $tree($source);
            $after = $tree($case['inputAfter']);
            $patch = $typed::diffTree($before, $after);

            return ['patch' => $patch, 'applies' => $typed::encodeTree($typed::applyPatch($before, $patch)) === $typed::encodeTree($after)];
        default:
            $fingerprint = isset($case['fingerprintOf']) ? $typed::treeFingerprint($tree($case['fingerprintOf'])) : null;
            $reader = 'MarkupCarve\\Carve\\Json\\PatchOperationReader';
            $operations = (new $reader())->fromJson($case['patchJson'] ?? json_encode($case['patch'], JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR));
            $result = $typed::applyPatch($tree($source), $operations, $fingerprint);

            return ['tree' => json_decode($typed::encodeTree($result), true, 4096, JSON_THROW_ON_ERROR)];
    }
}

/**
 * The same cases on an engine without the typed facade, through the engine tree calls `Carve2` names.
 */
function engineTreeCase(string $kind, string $source, array $case): array
{
    switch ($kind) {
        case 'fingerprint':
            if (isset($case['json'])) {
                return ['fingerprint' => Carve2::treeFingerprint(Carve2::decodeTree($case['json']))];
            }

            return ['fingerprint' => ($case['of'] ?? null) === 'tree'
                ? Carve2::treeFingerprint(positionlessTree($source))
                : Carve2::sourceFingerprint($source)];
        case 'diff':
            $before = positionlessTree($source);
            $after = positionlessTree($case['inputAfter']);
            $patch = Carve2::diffTree($before, $after);

            return ['patch' => $patch, 'applies' => Carve2::encodeTree(Carve2::applyPatch($before, $patch)) === Carve2::encodeTree($after)];
        default:
            $fingerprint = isset($case['fingerprintOf'])
                ? ['fingerprint' => Carve2::treeFingerprint(positionlessTree($case['fingerprintOf']))] : [];
            $tree = Carve2::applyPatch(positionlessTree($source), $case['patch'], $fingerprint);

            return ['tree' => json_decode(Carve2::encodeTree($tree), true, 4096, JSON_THROW_ON_ERROR)];
    }
}

function runCase(array $case): array
{
    if (isset($case['host']['limits']) && !property_exists(SnippetExpander::class, 'testLimits')) {
        return ['unsupported' => 'host limits are not offered'];
    }
    $kind = $case['kind'] ?? 'render';
    $source = $case['input'] ?? $case['source'] ?? '';
    if (isset($case['inputBytes'])) {
        $source = hex2bin(str_replace(' ', '', $case['inputBytes']));
    }
    foreach ($case['options']['renderers'] ?? [] as $renderer) {
        if ($renderer !== 'standard' && !(is_array($renderer) && (isset($renderer['standard']) || (isset($renderer['output']) && offersOutputNodes() && onlyFixedRenderers($case['options']))))) {
            return ['unsupported' => 'standard renderer host options are not offered'];
        }
    }
    try {
        $options = optionsOf($case);
    } catch (Throwable $error) {
        // An engine without a standard factory the case names.
        return ['accepted' => false, 'error' => $error::class, 'message' => $error->getMessage()];
    }
    $transforms = $options['documentTransforms'];
    unset($options['documentTransforms']);
    $options = withFixedRenderers($options, $case['tree'] ?? null);
    $previousLimits = property_exists(SnippetExpander::class, 'testLimits') ? SnippetExpander::$testLimits : null;
    if (isset($case['host']['limits'])) {
        SnippetExpander::$testLimits = $case['host']['limits'];
    }
    try {
        switch ($kind) {
            case 'equivalent':
                $first = json_decode(Carve2::toJson($source, parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR);
                $second = json_decode(Carve2::toJson($case['equivalentInput'], parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR);
                return ['applies' => withoutSourcePositions($first) === withoutSourcePositions($second)];
            case 'migrate':
                if (!method_exists(Carve2::class, 'migrateTree')) {
                    return ['unsupported' => 'migrate has no 0.2 PHP API'];
                }
                $result = Carve2::migrateTree($case['tree'], $options);
                return ['tree' => $result['document'], 'diagnostics' => $result['diagnostics']];
            case 'render':
            case 'include':
                if (isset($case['host'])) {
                    if (!method_exists(Carve2::class, 'renderWithDocumentTransforms')) {
                        return ['unsupported' => 'renderWithDocumentTransforms is not offered'];
                    }
                    $result = Carve2::renderWithDocumentTransforms($case['tree'] ?? $source, [...$transforms, ...hostTransforms($case['host'])], $options);
                    return ['html' => $result->html, 'diagnostics' => findings($result->diagnostics), 'suppressed' => suppressedOf($result)];
                }
                if (isset($case['tree']) && !isset($case['source']) && !isset($case['input'])) {
                    $doc = \MarkupCarve\Carve2\Json\TreeReader::read(json_encode($case['tree'], JSON_THROW_ON_ERROR), $options);
                    $result = $transforms !== [] ? Carve2::renderWithDocumentTransforms($doc, $transforms, $options) : Carve2::renderWithDiagnostics($doc, $options);
                    return ['html' => $result->html, 'diagnostics' => findings($result->diagnostics), 'suppressed' => suppressedOf($result)];
                }
                if ($transforms !== []) {
                    $result = Carve2::renderWithDocumentTransforms($source, $transforms, $options);
                    return ['html' => $result->html, 'diagnostics' => findings($result->diagnostics), 'suppressed' => suppressedOf($result)];
                }
                $result = publicIncludeCall($case, $options)
                    ? publicIncludeResult('renderWithDiagnostics', $source, $options)
                    : Carve2::renderWithDiagnostics($source, $options);
                $diagnostics = $result->diagnostics;
                if (($case['area'] ?? null) === 'examples' && isset($case['expected']['diagnostics'])) {
                    $diagnostics = array_merge($diagnostics, Carve2::lint($source, lintOptions($options)));
                }
                return ['html' => $result->html, 'tree' => json_decode(Carve2::toJson($source, parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR), 'diagnostics' => findings($diagnostics), 'suppressed' => suppressedOf($result)];
            case 'parse':
                $result = Carve2::parseWithDiagnostics($source, $options);
                if (finalTypedOptions() && isset($case['files'])) {
                    // The call above refuses unread options, but counts a finding of a selection from its start; the public one counts in the file.
                    $typed = TYPED_CARVE;
                    $result = $typed::parseWithDiagnostics($source, typedExportOptions($options));
                    return [
                        'tree' => json_decode($typed::encodeTree($result->tree), true, 4096, JSON_THROW_ON_ERROR),
                        'diagnostics' => findings($result->diagnostics),
                        'suppressed' => suppressedOf($result),
                    ];
                }
                return [
                    'tree' => (new TreeEncoder())->encode($result->tree, $source),
                    'diagnostics' => findings($result->diagnostics),
                    'suppressed' => suppressedOf($result),
                ];
            case 'lint':
                return [
                    'diagnostics' => findings(Carve2::lint($source, $options)),
                    ...(($case['area'] ?? null) === 'examples'
                        ? ['tree' => json_decode(Carve2::toJson($source, parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR)]
                        : []),
                ];
            case 'format':
            case 'write-example':
                $result = Carve2::formatWithDiagnostics($source, $options);
                $out = ['carve' => $result->source, 'diagnostics' => findings($result->diagnostics)];
                if ($kind === 'write-example') {
                    if (isset($case['expected']['html'])) {
                        $out['html'] = Carve2::toHtml($source, parseOptions($options));
                    }
                    $out['tree'] = json_decode(Carve2::toJson($source, parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR);
                }
                return $out;
            case 'write':
                if (finalTypedOptions()) {
                    $typed = TYPED_CARVE;
                    $document = (new \MarkupCarve\Carve\Writer\WriterInput())->document($case['tree']);
                    $layout = isset($case['layout']) ? (new \MarkupCarve\Carve\Layout\LayoutReader())->fromJson(
                        json_encode($case['layout'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                    ) : null;
                    $typedOptions = typedExportOptions($options);
                    if (isset($case['expected']['refusal'])) {
                        return ['carve' => $typed::write($document, $typedOptions, $layout)];
                    }
                    $result = $typed::writeWithDiagnostics($document, $typedOptions, $layout);
                    return ['carve' => $result->source, 'diagnostics' => findings($result->diagnostics)];
                }
                if (isset($case['expected']['refusal'])) {
                    return ['carve' => Carve2::write($case['tree'], $case['layout'] ?? null, $options)];
                }
                $result = Carve2::writeWithDiagnostics($case['tree'], $case['layout'] ?? null, $options);
                return ['carve' => $result->source, 'diagnostics' => findings($result->diagnostics)];
            case 'layout':
                if (publicIncludeCall($case, $options)) {
                    $result = publicIncludeResult('parseWithLayout', $source, $options);
                    return [
                        'tree' => json_decode((TYPED_CARVE)::encodeTree($result->tree), true, 4096, JSON_THROW_ON_ERROR),
                        'layout' => $result->layout,
                        'diagnostics' => findings($result->diagnostics),
                    ];
                }
                $result = Carve2::parseWithLayout($source, $options);
                return ['tree' => (new TreeEncoder())->encode($result->tree, $source), 'layout' => $result->layout, 'diagnostics' => findings($result->diagnostics)];
            case 'layout-fixture':
                // The writer is the call that reads a supplied sidecar (C2-W-001); it gets the tree of the sidecar's source.
                $layoutSource = isset($case['input'])
                    ? hex2bin(str_replace(' ', '', $case['input'])) : (string) ($case['layout']['source'] ?? '');
                $parsed = Carve2::parseWithLayout($layoutSource, $options);
                try {
                    if (finalTypedOptions()) {
                        $typed = TYPED_CARVE;
                        $tree = $typed::parse($layoutSource, typedExportOptions(parseOptions($options)));
                        $layout = (new \MarkupCarve\Carve\Layout\LayoutReader())->fromJson(
                            json_encode($case['layout'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                        );
                        $typed::writeWithDiagnostics($tree, typedExportOptions($options), $layout);
                    } else {
                        Carve2::writeWithDiagnostics($parsed->tree, $case['layout'], $options);
                    }
                } catch (Throwable $error) {
                    return ['accepted' => false, 'error' => $error::class];
                }
                return ['accepted' => true, 'layout' => $parsed->layout];
            case 'import':
                $result = Carve2::importDocument($case['input'] ?? $case['html'], ['from' => $case['importFormat'] ?? 'html', ...$options]);
                return ['tree' => importTree($result), 'carve' => $result->source, 'diagnostics' => findings($result->diagnostics), 'suppressed' => suppressedOf($result)];
            case 'tree':
            case 'refused-tree':
            case 'supplied-tree':
                $tree = $case['json'] ?? $case['treeJson'];
                if (finalTypedOptions() && isset($options['extensions'])) {
                    // The reader takes definitions: a name registers nothing, so no rule of the catalog would apply (C2-X-038).
                    $options['extensions'] = typedExportExtensions($options['extensions']);
                }
                $doc = \MarkupCarve\Carve2\Json\TreeReader::read($tree, [
                    ...$options,
                    ...(array_key_exists('annotations', $case) ? ['annotations' => $case['annotations']] : []),
                ]);
                return ['accepted' => true, 'tree' => (new TreeEncoder())->encode($doc, null)];
            case 'position':
                if (!method_exists(Carve2::class, 'positionOf')) {
                    return ['unsupported' => 'positionOf is not offered'];
                }
                try {
                    return Carve2::positionOf($source, $case['offset']);
                } catch (Throwable $error) {
                    // PHP names the refused option in the message (`option offset: ...`), not in a path field.
                    $path = preg_match('/^option (\w+):/', $error->getMessage(), $m) ? '/' . $m[1] : null;
                    return ['accepted' => false, 'error' => $error::class, 'message' => $error->getMessage(), 'path' => $path, ...errorFields($error)];
                }
            case 'fingerprint':
            case 'diff':
            case 'patch':
                return typedTreePatch() ? typedTreeCase($kind, $source, $case) : engineTreeCase($kind, $source, $case);
            case 'source-patch':
                // applySourcePatch (C2-T-068); an engine commit without it reports the kind unsupported. The typed
                // carve-php facade (carve-php#6885) offers it on `Carve`, not on the engine-tree `Engine`, and
                // `SourcePatchReader` decodes the patch: from JSON text since carve-php 0.2.1 (carve#8042), from the
                // decoded array before. A carve-php commit before the error table (C2-T-080) has no reason codes to
                // compare, so it reports the kind unsupported.
                $readerClass = 'MarkupCarve\\Carve\\SourcePatch\\SourcePatchReader';
                $api = method_exists(Carve2::class, 'applySourcePatch') ? Carve2::class : TYPED_CARVE;
                $fromJson = method_exists($readerClass, 'fromJson');
                if (!method_exists($api, 'applySourcePatch') || (!$fromJson && !method_exists($readerClass, 'read'))
                    || !enum_exists('MarkupCarve\\Carve\\SourcePatch\\SourcePatchErrorReason')) {
                    return ['unsupported' => 'applySourcePatch is not offered'];
                }
                $patch = $fromJson
                    ? (new $readerClass())->fromJson($case['sourcePatchJson'])
                    : (new $readerClass())->read($case['sourcePatch']);
                return ['carve' => $api::applySourcePatch($source, $patch)];
            case 'reversible-patch':
                // applyReversibleTreePatch (C2-T-071); `ReversibleTreePatchReader` decodes the patch.
                $readerClass = 'MarkupCarve\\Carve\\ReversiblePatch\\ReversibleTreePatchReader';
                if (!method_exists($readerClass, 'fromJson')) {
                    return ['unsupported' => 'applyReversibleTreePatch is not offered'];
                }
                $reader = new $readerClass();
                if (method_exists(Carve2::class, 'applyReversibleTreePatch')) {
                    $patch = $reader->fromJson($case['reversiblePatchJson']);
                    $tree = Carve2::applyReversibleTreePatch(positionlessTree($source), $patch, $case['direction']);
                    return ['tree' => json_decode(Carve2::encodeTree($tree), true, 4096, JSON_THROW_ON_ERROR)];
                }
                // The typed facade takes a typed tree and a `PatchDirection`; the reader's `direction()` refuses an
                // unknown direction.
                if (!method_exists(TYPED_CARVE, 'applyReversibleTreePatch') || !method_exists($readerClass, 'direction')) {
                    return ['unsupported' => 'applyReversibleTreePatch is not offered'];
                }
                $typed = TYPED_CARVE;
                $direction = $reader->direction($case['direction']);
                $patch = $reader->fromJson($case['reversiblePatchJson']);
                $tree = $typed::decodeTree(Carve2::encodeTree(positionlessTree($source)));
                $tree = $typed::applyReversibleTreePatch($tree, $patch, $direction);
                return ['tree' => json_decode($typed::encodeTree($tree), true, 4096, JSON_THROW_ON_ERROR)];
            case 'export':
                // The Markdown, plain-text and ANSI exports (C2-T-003, C2-H-209).
                return exportCase($source, $case, $options);
            case 'view':
                // The resolved render view (C2-T-054), on the typed facade since carve-php 0.2.1.
                if (!finalTypedOptions() || !method_exists(TYPED_CARVE, 'renderView')) {
                    return ['unsupported' => 'renderView is not offered'];
                }
                $typed = TYPED_CARVE;
                $input = isset($case['tree']) ? $typed::decodeTree(json_encode($case['tree'], JSON_THROW_ON_ERROR)) : $source;
                $view = $typed::renderView($input, typedExportOptions($options));

                return ['tree' => json_decode($view->json(), true, 4096, JSON_THROW_ON_ERROR)];
            case 'tree-fixture':
                return ['accepted' => true, 'tree' => json_decode(Carve2::toJson($source, parseOptions($options)), true, 4096, JSON_THROW_ON_ERROR)];
            default:
                return ['unsupported' => $kind . ' has no 0.2 PHP API'];
        }
    } catch (Throwable $error) {
        $path = $error->pointer ?? $error->path ?? null;
        // The PHP option exception names its option in the message rather than
        // carrying a pointer. Preserve that field in the readiness contract.
        if ($path === null && str_ends_with($error::class, '\\OptionError')
            && preg_match('/^option ([A-Za-z][A-Za-z0-9]*)(?::|\\b)/', $error->getMessage(), $match)) {
            $path = '/' . $match[1];
        }
        return [
            'accepted' => false,
            'error' => $error::class,
            'message' => $error->getMessage(),
            'path' => $path,
            'diagnostics' => isset($error->diagnostics) ? findings($error->diagnostics) : [],
            ...errorFields($error),
        ];
    } finally {
        if (property_exists(SnippetExpander::class, 'testLimits')) {
            SnippetExpander::$testLimits = $previousLimits;
        }
    }
}

$input = stream_get_contents(STDIN);
$cases = json_decode($input, true, 4096, JSON_THROW_ON_ERROR);
// Trees, reversible and source patches are read as JSON text, where an array decode would turn `{}` into a list.
foreach ($cases as $i => $case) {
    if (($case['kind'] ?? null) === 'reversible-patch') {
        $objects ??= json_decode($input, false, 4096, JSON_THROW_ON_ERROR);
        $cases[$i]['reversiblePatchJson'] = json_encode($objects[$i]->reversiblePatch, JSON_THROW_ON_ERROR);
    } elseif (($case['kind'] ?? null) === 'source-patch' && array_key_exists('sourcePatch', $case)) {
        $objects ??= json_decode($input, false, 4096, JSON_THROW_ON_ERROR);
        $cases[$i]['sourcePatchJson'] = json_encode($objects[$i]->sourcePatch, JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    } elseif (($case['kind'] ?? null) === 'patch' && isset($case['patch'])) {
        $objects ??= json_decode($input, false, 4096, JSON_THROW_ON_ERROR);
        $cases[$i]['patchJson'] = json_encode($objects[$i]->patch, JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    } elseif (in_array($case['kind'] ?? null, ['tree', 'refused-tree', 'supplied-tree'], true) && isset($case['tree'])) {
        $objects ??= json_decode($input, false, 4096, JSON_THROW_ON_ERROR);
        $cases[$i]['treeJson'] = json_encode($objects[$i]->tree, JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    }
}
$out = array_map('runCase', $cases);
echo json_encode($out, JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_SLASHES), "\n";

/**
 * The fields of data/errors.json beside path and diagnostics (C2-T-080), as the error carries them.
 *
 * @return array<string, mixed>
 */
function errorFields(Throwable $error): array
{
    $fields = [];
    foreach (['reason', 'option', 'profile', 'limit', 'from'] as $name) {
        if (!property_exists($error, $name) || !isset($error->{$name})) {
            continue;
        }
        $value = $error->{$name};
        $fields[$name] = $value instanceof BackedEnum ? $value->value : $value;
    }

    return $fields;
}
