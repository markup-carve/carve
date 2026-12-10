<?php

declare(strict_types=1);

// Lint driver for scripts/lint-parity.mjs: stdin [{source, extensions}], stdout one finding list per case.
use MarkupCarve\Carve\Carve;
use MarkupCarve\Carve\Extension\Citations;
use MarkupCarve\Carve\Extension\Glossary;
use MarkupCarve\Carve\Options;

$engine = getenv('CARVE_PHP_DIR');
if (!$engine || !is_file($engine . '/vendor/autoload.php')) {
    fwrite(STDERR, "CARVE_PHP_DIR must be an installed next2 checkout\n");
    exit(2);
}
require $engine . '/vendor/autoload.php';

$cases = json_decode((string)stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
// The preview and final 0.2.1 APIs take typed options; 0.2.0 took an options array.
$finalTyped = class_exists(Options::class) && (new ReflectionClass(Options::class))->isReadOnly();
$previewOptions = \MarkupCarve\Carve\Generated\Options::class;
$typed = $finalTyped || class_exists($previewOptions);
$typedOptions = $finalTyped ? Options::class : $previewOptions;
$extensionOptions = $typed
    ? new $typedOptions(extensions: [Citations::bundle(), Glossary::bundle()])
    : ['extensions' => [...Citations::bundle()->definitions(), ...Glossary::bundle()->definitions()]];
$coreOptions = $typed ? null : [];
$out = [];
foreach ($cases as $case) {
    try {
        $found = Carve::lint($case['source'], $case['extensions'] ? $extensionOptions : $coreOptions);
        $list = [];
        foreach ($found as $d) {
            if (empty($case['allChannels']) && $d->channel !== 'lint') {
                continue;
            }
            // carve-php 0.2.1 (carve-php#6884) holds the range as `?ByteRange $range`; earlier engines use -1 for none.
            $range = property_exists($d, 'range') ? $d->range : null;
            $start = property_exists($d, 'range') ? ($range->startOffset ?? -1) : $d->startOffset;
            $end = property_exists($d, 'range') ? ($range->endOffset ?? -1) : $d->endOffset;
            $list[] = ['code' => $d->code, 'start' => $start, 'end' => $end, 'message' => $d->message];
        }
        $out[] = $list;
    } catch (Throwable $e) {
        $out[] = [['code' => 'ERROR:' . $e::class, 'start' => null, 'end' => null, 'message' => $e->getMessage()]];
    }
}
echo json_encode($out, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
