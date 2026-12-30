#!/usr/bin/env bash
# Installs carve-php without dev tools but with the packages its importers need.
# A plain `--no-dev` install leaves out league/commonmark and php-collective/djot, so every GFM,
# Markdown and Djot import case fails with ImportInputError instead of being measured (carve#7382).
# Usage: scripts/install-carve-php.sh <carve-php checkout>
set -euo pipefail

cd "${1:?usage: install-carve-php.sh <carve-php checkout>}"
composer install --no-dev --no-interaction --no-progress

# The constraints come from the engine's own require-dev, so they follow the checked-out ref.
mapfile -t packages < <(php -r '
    $c = json_decode(file_get_contents("composer.json"), true);
    foreach (["league/commonmark", "php-collective/djot"] as $p) {
        $v = $c["require-dev"][$p] ?? null;
        if ($v === null) { fwrite(STDERR, "composer.json has no require-dev entry for $p\n"); exit(1); }
        // Older refs allow djot 0.1.38, whose parser signatures their Djot importer cannot extend.
        if ($p === "php-collective/djot" && in_array($v, ["^0.1.36", "^0.1.37"], true)) { $v = "0.1.37"; }
        echo "$p:$v\n";
    }
')
composer require --no-interaction --no-progress --update-no-dev "${packages[@]}"
