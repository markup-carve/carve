<?php
// The carve-php adapter of the editor JSON host corpus (scripts/editor-corpus.mjs): reads the cases on stdin and
// prints, per case, the save to Carve, the load of that source and the second save.
// Usage: php scripts/editor-corpus-php.php <carve-php checkout> < cases.json

declare(strict_types=1);

use MarkupCarve\Carve\ProseMirror\MappingEntry;
use MarkupCarve\Carve\ProseMirror\Placement;
use MarkupCarve\Carve\ProseMirror\ProseMirrorRenderer;
use MarkupCarve\Carve\ProseMirror\ProseMirrorToCarve;

require ($argv[1] ?? __DIR__ . '/../engines/carve-php') . '/vendor/autoload.php';

/**
 * The declared JSON mapping of a case as the typed table the PHP bridge takes.
 *
 * @param array<string, mixed>|null $json
 *
 * @return array{nodes: array<string, MappingEntry>, marks: array<string, MappingEntry>}|null
 */
function mapping(?array $json): ?array
{
    if ($json === null) {
        return null;
    }
    $out = ['nodes' => [], 'marks' => []];
    foreach (['nodes', 'marks'] as $kind) {
        foreach ($json[$kind] ?? [] as $name => $entry) {
            $out[$kind][$name] = MappingEntry::declared(
                Placement::from($entry['as']),
                $entry['class'],
                $entry['attributes'] ?? [],
                content: $entry['content'] ?? false,
                carve: $entry['carve'] ?? false,
                ignoredAttributes: $entry['ignoredAttributes'] ?? [],
            );
        }
    }

    return $out;
}

/**
 * @param array<string, mixed> $case
 *
 * @return array<string, mixed>
 */
function runCase(array $case): array
{
    $id = $case['id'];
    $stage = 'save';
    try {
        $mapping = mapping($case['mapping'] ?? null);
        $save = new ProseMirrorToCarve($mapping);
        $saved = $save->convert($case['doc']);
        $ignored = array_map(
            static fn ($item): array => ['path' => $item->path, 'type' => $item->nodeType, 'attribute' => $item->attribute],
            $save->ignoredAttributes(),
        );
        $stage = 'load';
        $reloaded = (new ProseMirrorRenderer($mapping))->renderSource($saved);
        $stage = 'save2';
        $saved2 = (new ProseMirrorToCarve($mapping))->convert($reloaded);

        return ['id' => $id, 'saved' => $saved, 'reloaded' => $reloaded, 'saved2' => $saved2, 'ignored' => $ignored];
    } catch (Throwable $error) {
        return ['id' => $id, 'stage' => $stage, 'error' => $error->getMessage()];
    }
}

$cases = json_decode((string)stream_get_contents(STDIN), true, 4096, JSON_THROW_ON_ERROR);
echo json_encode(array_map('runCase', $cases), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION);
