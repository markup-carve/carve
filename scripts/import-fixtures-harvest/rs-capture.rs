
// Appended to src/api/import.rs of the harvest clone: one JSON line per importDocument call.
thread_local! {
    static HARVEST_DEPTH: std::cell::Cell<usize> = const { std::cell::Cell::new(0) };
}

/// Only the outermost import call of a thread is a test call; `import_document` calls `import_from`.
fn harvest_enter() -> bool {
    HARVEST_DEPTH.with(|depth| {
        depth.set(depth.get() + 1);
        depth.get() == 1
    })
}

fn harvest_leave() {
    HARVEST_DEPTH.with(|depth| depth.set(depth.get() - 1));
}
fn harvest_record(
    input: &str,
    opts: &ImportOptions,
    from: super::ImportFormat,
    limits: Option<&LossOptions>,
    ids: Option<&[String]>,
    result: &Result<Imported, Error>,
) {
    use std::io::Write as _;
    let Ok(log) = std::env::var("HARVEST_LOG") else {
        return;
    };
    let from = ["html", "markdown", "gfm", "djot", "bbcode"]
        .into_iter()
        .find(|name| super::ImportFormat::from_name(name) == Some(from))
        .unwrap_or("html");
    let defaults = ImportOptions::default();
    let mut options = serde_json::Map::new();
    let mut flag = |name: &str, on: bool, default: bool| {
        if on != default {
            options.insert(name.into(), serde_json::Value::Bool(on));
        }
    };
    flag("rawHtml", opts.raw_html, false);
    flag("strictLosses", opts.strict_losses, false);
    flag("listTable", opts.list_table, false);
    flag("math", opts.math, false);
    flag("highlight", opts.dialect.highlight, false);
    flag("superscript", opts.dialect.superscript, false);
    flag("fencedDivs", opts.dialect.fenced_divs, false);
    flag("attributes", opts.dialect.attributes, false);
    flag("inlineFootnotes", opts.dialect.inline_footnotes, false);
    if let Some(on) = opts.dialect.abbreviations {
        options.insert("abbreviations".into(), serde_json::Value::Bool(on));
    }
    if opts.adapter != defaults.adapter {
        options.insert("adapter".into(), opts.adapter.name().into());
    }
    if !opts.labels.is_empty() {
        options.insert("labels".into(), serde_json::json!(opts.labels));
    }
    let (allow_losses, max_losses) =
        limits.map_or((&opts.allow_losses, opts.max_losses), |l| (&l.allow_losses, l.max_losses));
    if !allow_losses.is_empty() {
        options.insert("allowLosses".into(), serde_json::json!(allow_losses));
    }
    if max_losses != defaults.max_losses {
        options.insert("maxLosses".into(), max_losses.into());
    }
    if let Some(n) = opts.max_nodes {
        options.insert("maxNodes".into(), n.into());
    }
    if let Some(n) = opts.max_depth {
        options.insert("maxDepth".into(), n.into());
    }
    if let Some(ids) = ids {
        options.insert("preserveHeadingIds".into(), serde_json::json!(ids));
    }
    let binary = std::env::current_exe()
        .ok()
        .and_then(|p| p.file_name().map(|n| n.to_string_lossy().into_owned()));
    let line = serde_json::json!({
        "engine": "rs",
        "file": binary,
        "test": std::thread::current().name(),
        "from": from,
        "input": input,
        "options": options,
        "optionError": matches!(result, Err(Error::Option { .. })),
    });
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).append(true).open(log) {
        let _ = file.write_all(format!("{line}\n").as_bytes());
    }
}
