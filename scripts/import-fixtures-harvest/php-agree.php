<?php
// Runs carve-php's own fixture comparison (ImportFixturesTest::mismatches) on candidate cases.
// argv: carve-php checkout, cases JSON file ([{id, format, input, options, expected, from}]); prints failing ids.
declare(strict_types=1);

[, $root, $casesFile] = $argv;
require $root . '/vendor/autoload.php';

$pinned = json_decode((string)file_get_contents($root . '/spec/conformance/import/html/tests.json'), true, 4096, JSON_THROW_ON_ERROR);
$astVersion = $pinned['cases'][0]['expected']['tree']['astVersion'] ?? null;

$test = new \MarkupCarve\Carve\Test\Conformance\ImportFixturesTest('testFixture');
$mismatches = new \ReflectionMethod($test, 'mismatches');
$cases = json_decode((string)file_get_contents($casesFile), true, 4096, JSON_THROW_ON_ERROR);
foreach ($cases as $case) {
    if ($astVersion !== null && isset($case['expected']['tree'])) {
        $case['expected']['tree']['astVersion'] = $astVersion;
    }
    try {
        $problems = $mismatches->invoke($test, $case, $case['from']);
    } catch (\Throwable $error) {
        $problems = [$error::class];
    }
    if ($problems !== []) {
        echo $case['id'], "\n";
    }
}
