<?php

declare(strict_types=1);

require $argv[1];

\MarkupCarve\Carve\Carve::parse(file_get_contents($argv[2]));
