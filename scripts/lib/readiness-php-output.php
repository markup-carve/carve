<?php

declare(strict_types=1);

use MarkupCarve\Carve\Extension\ExtensionDefinition;
use MarkupCarve\Carve\Extension\Output\Attribute;
use MarkupCarve\Carve\Extension\Output\Content;
use MarkupCarve\Carve\Extension\Output\Element;
use MarkupCarve\Carve\Extension\Output\Fragment;
use MarkupCarve\Carve\Extension\Output\InvalidOutput;
use MarkupCarve\Carve\Extension\Output\OutputNode;
use MarkupCarve\Carve\Extension\Output\Raw;
use MarkupCarve\Carve\Extension\Output\Text;
use MarkupCarve\Carve\Json\TypedTree;

/** Structured renderer output (C2-X-083) came with carve-php 0.2.1. */
function offersOutputNodes(): bool
{
    return interface_exists(OutputNode::class);
}

/**
 * conformance/README.md: `{ output, trustedRaw }` is a fixed renderer. The JSON is read inside the renderer call, so a
 * value that is no output node fails that call and the host writes the fallback (C2-X-084, C2-X-050).
 */
function withFixedRenderers(array $options): array
{
    foreach ($options['renderers'] ?? [] as $name => $choice) {
        if (!is_array($choice) || !isset($choice['output'])) {
            continue;
        }
        $output = $choice['output'];
        $options['extensions'][] = new ExtensionDefinition(
            (string)$name,
            '1',
            renderer: static fn (object $node, object $host): OutputNode => outputNode($output),
            trustedRaw: $choice['trustedRaw'] ?? false,
        );
        unset($options['renderers'][$name]);
    }
    if (($options['renderers'] ?? null) === []) {
        unset($options['renderers']);
    }

    return $options;
}

function outputNode(mixed $value): OutputNode
{
    try {
        return match ($value['type']) {
            'element' => new Element(
                $value['name'],
                array_map(static fn (array $pair): Attribute => new Attribute(...$pair), $value['attributes'] ?? []),
                array_map(outputNode(...), $value['children'] ?? []),
            ),
            'text' => new Text($value['value']),
            'fragment' => new Fragment(array_map(outputNode(...), $value['children'])),
            'content' => new Content(array_map(TypedTree::fromEncoded(...), $value['nodes']), $value['block'], $value['depth'] ?? 0),
            'raw' => new Raw($value['html']),
        };
    } catch (TypeError | UnhandledMatchError $error) {
        throw new InvalidOutput($error->getMessage());
    }
}
