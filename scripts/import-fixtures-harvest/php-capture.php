<?php
// PHPUnit bootstrap for the harvest clone: the patched Carve::importDocument calls carve_harvest_record().
declare(strict_types=1);

require getenv('HARVEST_PHP_ROOT') . '/vendor/autoload.php';

function carve_harvest_record(string $input, array $options, bool $optionError): void
{
    $test = null;
    $file = null;
    foreach (debug_backtrace(DEBUG_BACKTRACE_PROVIDE_OBJECT) as $frame) {
        $object = $frame['object'] ?? null;
        if ($object instanceof \PHPUnit\Framework\TestCase) {
            // The #7711 form: method name, a space, then PHPUnit's " with data set ..." suffix.
            $dataSet = $object->dataSetAsString();
            $test = $object->name() . ($dataSet === '' ? '' : ' ' . $dataSet);
            $file = (string)(new \ReflectionClass($object))->getFileName();
            break;
        }
    }
    $root = rtrim((string)getenv('HARVEST_PHP_ROOT'), '/') . '/';
    if ($file !== null && str_starts_with($file, $root)) {
        $file = substr($file, strlen($root));
    }
    $from = $options['from'] ?? 'html';
    unset($options['from']);
    $line = json_encode([
        'engine' => 'php',
        'file' => $file,
        'test' => $test,
        'from' => $from,
        'input' => $input,
        'options' => (object)$options,
        'optionError' => $optionError,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    if ($line !== false) {
        file_put_contents((string)getenv('HARVEST_LOG'), $line . "\n", FILE_APPEND | LOCK_EX);
    }
}
