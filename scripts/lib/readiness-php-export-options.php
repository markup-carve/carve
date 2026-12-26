<?php

declare(strict_types=1);

/** The preview and final typed APIs publish the same option types in different namespaces. */
function finalTypedOptions(): bool
{
    $options = \MarkupCarve\Carve\Options::class;
    return class_exists($options) && (new ReflectionClass($options))->isReadOnly();
}

/** @return class-string */
function typedOptionClass(string $name): string
{
    return 'MarkupCarve\\Carve\\' . (finalTypedOptions() ? 'Option\\' : 'Generated\\Option\\') . $name;
}

/** Preserve parse-option refusals before the typed export path constructs its options. */
function validateExportParseValues(array $options): void
{
    $headingIds = typedOptionClass('HeadingIds');
    if (array_key_exists('extensions', $options)
        && (!is_array($options['extensions']) || !array_is_list($options['extensions']))) {
        throw new \MarkupCarve\Carve\CarveOptionError('extensions', 'not a list');
    }
    if (array_key_exists('headingIds', $options)
        && (!is_string($options['headingIds'])
            || $headingIds::tryFrom($options['headingIds']) === null)) {
        throw new \MarkupCarve\Carve\CarveOptionError('headingIds', 'bad value');
    }
    if (array_key_exists('includes', $options) && $options['includes'] !== null
        && (!is_array($options['includes']) || !($options['includes']['resolver'] ?? null) instanceof Closure)) {
        throw new \MarkupCarve\Carve\CarveOptionError('includes', 'invalid resolver');
    }
    if (is_array($options['includes'] ?? null)) {
        validateExportIncludeFields($options['includes']);
    }
}

/** Match the public array API's field-level include refusals. */
function validateExportIncludeFields(array $includes): void
{
    $limits = ['depth', 'bytes', 'maxDiagnostics', 'count'];
    foreach ($includes as $key => $value) {
        if ($key === 'resolver') continue;
        if ($key === 'file' && ($value === null || is_string($value))) continue;
        if (in_array($key, $limits, true) && is_int($value) && $value >= 0) continue;
        throw new \MarkupCarve\Carve\CarveOptionError('includes', 'invalid field ' . $key);
    }
}

/** Preserve array export option refusals before constructing the public typed values. */
function validateExportValues(array $options): void
{
    $renderProfile = typedOptionClass('RenderProfile');
    foreach (['smartTypography', 'strictLosses', 'roundtrip'] as $name) {
        if (array_key_exists($name, $options) && !is_bool($options[$name])) {
            throw new \MarkupCarve\Carve\CarveOptionError($name, 'not a boolean');
        }
    }
    foreach (['maxLosses', 'headingShift'] as $name) {
        if (array_key_exists($name, $options) && (!is_int($options[$name]) || $options[$name] < 0)) {
            throw new \MarkupCarve\Carve\CarveOptionError($name, 'not a count');
        }
    }
    if (array_key_exists('profile', $options) && (!is_string($options['profile'])
        || $renderProfile::tryFrom($options['profile']) === null)) {
        throw new \MarkupCarve\Carve\CarveOptionError('profile', 'bad value');
    }
    validateExportUrlPolicy($options);
    validateExportSocial($options);
}

function validateExportUrlPolicy(array $options): void
{
    if (!array_key_exists('urlPolicy', $options)) return;
    $policy = $options['urlPolicy'];
    if (!is_array($policy) || ($policy !== [] && array_is_list($policy))) {
        throw new \MarkupCarve\Carve\CarveOptionError('urlPolicy', 'not an object');
    }
    foreach (array_keys($policy) as $key) {
        if ($key !== 'allow' && $key !== 'deny') {
            throw new \MarkupCarve\Carve\CarveOptionError('urlPolicy', 'unknown field ' . $key);
        }
    }
    if (isset($policy['allow'], $policy['deny'])) {
        throw new \MarkupCarve\Carve\CarveOptionError('urlPolicy', 'both a deny list and an allow list');
    }
    $schemes = $policy['allow'] ?? $policy['deny'] ?? [];
    if (!is_array($schemes) || !array_is_list($schemes) || count(array_filter($schemes, 'is_string')) !== count($schemes)) {
        throw new \MarkupCarve\Carve\CarveOptionError('urlPolicy', 'not a list of strings');
    }
}

function validateExportSocial(array $options): void
{
    if (!array_key_exists('social', $options) || $options['social'] === null) return;
    $social = $options['social'];
    if (!is_array($social) || ($social !== [] && array_is_list($social))) {
        throw new \MarkupCarve\Carve\CarveOptionError('social', 'not an object');
    }
    foreach ($social as $key => $value) {
        if ($key === 'context') continue;
        if ($key === 'mentionUrl' || $key === 'tagUrl') {
            if (!is_string($value)) throw new \MarkupCarve\Carve\CarveOptionError('social', $key . ' is not a string');
            preg_match_all('/\{[A-Za-z0-9_]+\}/', $value, $matches);
            foreach ($matches[0] as $placeholder) {
                if ($placeholder !== '{name}') throw new \MarkupCarve\Carve\CarveOptionError('social', 'unsupported placeholder ' . $placeholder);
            }
            continue;
        }
        if (($key === 'resolveMention' || $key === 'resolveTag') && !$value instanceof Closure) {
            throw new \MarkupCarve\Carve\CarveOptionError('social', $key . ' is not a function');
        }
        if ($key !== 'resolveMention' && $key !== 'resolveTag') {
            throw new \MarkupCarve\Carve\CarveOptionError('social', 'unknown field ' . $key);
        }
    }
}
