//! Detects which carve-rs API the engine checkout carries, so the gate builds
//! against carve-rs main and against a pull request that renames the API.
use std::path::Path;

fn has(engine: &Path, file: &str, needle: &str) -> bool {
    std::fs::read_to_string(engine.join(file)).is_ok_and(|text| text.contains(needle))
}

fn main() {
    let engine = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../engines/carve-rs");
    for (cfg, file, needle) in [
        // carve-rs 0.2.1: `ParseOptions` beside `RenderOptions` (carve#8042).
        ("carve_parse_options", "src/options.rs", "pub struct ParseOptions"),
        // carve-rs 0.2.1: the include resolver answers an `IncludeAnswer` (carve#8042).
        ("carve_include_answer", "src/include/mod.rs", "pub struct IncludeAnswer"),
    ] {
        println!("cargo::rustc-check-cfg=cfg({cfg})");
        println!("cargo::rerun-if-changed={}", engine.join(file).display());
        if has(&engine, file, needle) {
            println!("cargo::rustc-cfg={cfg}");
        }
    }
}
