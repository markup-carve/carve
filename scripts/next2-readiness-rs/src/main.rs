use serde_json::{Value, json};
use serde::Deserialize;
use std::io::{self, Read};
use std::sync::Arc;
use std::collections::BTreeMap;
use std::cell::RefCell;

thread_local! {
    /// The include resolver of the current case's `files`, for the boundary calls.
    static INCLUDES: RefCell<Option<carve::include::Includes>> = const { RefCell::new(None) };
}

/// Every engine answer is read here: without serde's 128-level limit, and an
/// unreadable answer is a harness error, never `Null`.
fn decode(source: &str) -> Result<Value, Value> {
    let mut decoder = serde_json::Deserializer::from_str(source);
    decoder.disable_recursion_limit();
    Value::deserialize(&mut decoder).map_err(|error| json!({"accepted":false,"error":"HarnessError",
        "message":format!("engine answer is not readable JSON: {error}"),"path":null}))
}

/// The render options type: `Options` on carve-rs 0.2.0, `RenderOptions` from 0.2.1.
#[cfg(carve_parse_options)]
type Opts = carve::RenderOptions;
#[cfg(not(carve_parse_options))]
type Opts = carve::Options;

/// What a parse call takes: the parse settings of `o` from 0.2.1, `o` itself before.
#[cfg(carve_parse_options)]
fn parse_settings(o: &Opts) -> carve::api::ParseOptions { o.parse_options() }
#[cfg(not(carve_parse_options))]
fn parse_settings(o: &Opts) -> Opts { o.clone() }

#[cfg(carve_parse_options)]
fn named<T: std::str::FromStr>(name: &str) -> Option<T> { name.parse().ok() }
#[cfg(not(carve_parse_options))]
trait FromName: Sized { fn from_name(name: &str) -> Option<Self>; }
#[cfg(not(carve_parse_options))]
macro_rules! from_name { ($($t:ty),*) => { $(impl FromName for $t {
    fn from_name(name: &str) -> Option<Self> { <$t>::from_name(name) }
})* } }
#[cfg(not(carve_parse_options))]
from_name!(carve::options::HeadingIds, carve::options::Profile, carve::options::SoftBreak);
#[cfg(not(carve_parse_options))]
fn named<T: FromName>(name: &str) -> Option<T> { T::from_name(name) }

/// Labels are a typed `Labels` from 0.2.1 and a string map before.
#[cfg(carve_parse_options)]
fn set_labels(o: &mut Opts, labels: &serde_json::Map<String, Value>) {
    for (key, value) in labels {
        if let Some(text) = value.as_str() { let _ = o.labels.set(key, text); }
    }
}
#[cfg(not(carve_parse_options))]
fn set_labels(o: &mut Opts, labels: &serde_json::Map<String, Value>) {
    o.labels = labels.iter().filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_owned()))).collect();
}

/// A resolver's answer: `IncludeAnswer` from 0.2.1, a `(bytes, id)` pair before.
#[cfg(carve_include_answer)]
fn answer(bytes: Vec<u8>, id: String) -> carve::include::IncludeAnswer { carve::include::IncludeAnswer::new(bytes, id) }
#[cfg(not(carve_include_answer))]
fn answer(bytes: Vec<u8>, id: String) -> (Vec<u8>, String) { (bytes, id) }

/// The written source: `WriteResult::source` from 0.2.1; before, the result
/// converts to `Written` (the readiness baseline engine returns `Written` itself).
#[cfg(carve_parse_options)]
fn written_source(r: &carve::api::WriteResult) -> String { r.source.clone() }
#[cfg(not(carve_parse_options))]
fn written_source<W: Clone + Into<carve::api::Written>>(r: &W) -> String { r.clone().into().output }

#[cfg(carve_typed_standard_host)]
fn enable_standard(host: &mut carve::api::Carve, name: &str) -> Result<(), carve::api::Error> {
    let name: carve::api::StandardExtension = name.parse()?;
    host.enable_standard(name, false)
}
#[cfg(not(carve_typed_standard_host))]
fn enable_standard(host: &mut carve::api::Carve, name: &str) -> Result<(), carve::api::Error> {
    host.enable_standard(name, false)
}

fn options(v: &Value, files: Option<&Value>) -> Opts {
    let mut o = Opts::default();
    for (name, slot) in [
        ("roundtrip", &mut o.roundtrip), ("rawHtml", &mut o.raw_html),
        ("sections", &mut o.sections), ("smartTypography", &mut o.smart_typography),
        ("sourceLines", &mut o.source_lines), ("strictLosses", &mut o.strict_losses),
    ] {
        if let Some(value) = v[name].as_bool() { *slot = value; }
    }
    if let Some(h) = v["headingIds"].as_str().and_then(named) {
        o.heading_ids = h;
    }
    if let Some(p) = v["profile"].as_str().and_then(named) {
        o.profile = p;
    }
    if v["mode"] == "static" { o.mode = carve::options::Mode::Static; }
    if let Some(s) = v["softBreak"].as_str().and_then(named) {
        o.soft_break = s;
    }
    if let Some(n) = v["maxLosses"].as_u64() { o.max_losses = n as usize; }
    if let Some(n) = v["headingShift"].as_u64() { o.heading_shift = n as u8; }
    if let Some(social) = v["social"].as_object() {
        let mut urls = carve::options::Social::default();
        urls.mention_url = social.get("mentionUrl").and_then(Value::as_str).map(str::to_owned);
        urls.tag_url = social.get("tagUrl").and_then(Value::as_str).map(str::to_owned);
        o.social = Some(urls);
    }
    if let Some(allow) = v["urlPolicy"]["allow"].as_array() {
        o.url_policy = carve::options::UrlPolicy::Allow(allow.iter().filter_map(Value::as_str).map(str::to_owned).collect());
    } else if let Some(deny) = v["urlPolicy"]["deny"].as_array() {
        o.url_policy = carve::options::UrlPolicy::Deny(deny.iter().filter_map(Value::as_str).map(str::to_owned).collect());
    }
    if let Some(symbols) = v["symbols"].as_object() {
        o.symbols = symbols.iter().filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_owned()))).collect();
    }
    if let Some(labels) = v["labels"].as_object() {
        set_labels(&mut o, labels);
    }
    if let Some(files) = files {
        let mut map = BTreeMap::new();
        let mut errors = BTreeMap::new();
        for (name, file) in files.as_object().into_iter().flatten() {
            if let Some(error) = file["error"].as_str() {
                errors.insert(name.clone(), match error {
                    "outside-root" => carve::include::Cause::OutsideRoot,
                    "unreadable" => carve::include::Cause::Unreadable,
                    _ => carve::include::Cause::NotFound,
                });
                continue;
            }
            let bytes = file.as_str().or_else(|| file["text"].as_str()).map(str::as_bytes).map(<[u8]>::to_vec).unwrap_or_else(|| {
                let hex = file["bytes"].as_str().unwrap_or("").replace(' ', "");
                (0..hex.len()/2).filter_map(|i| u8::from_str_radix(hex.get(i*2..i*2+2)?, 16).ok()).collect()
            });
            map.insert(name.clone(), bytes);
        }
        let resolver: carve::include::Resolver = Arc::new(move |request| {
            if let Some(cause) = errors.get(request.path) { return Err(*cause); }
            map.get(request.path).map(|bytes| answer(bytes.clone(), request.path.to_string()))
                .ok_or(carve::include::Cause::NotFound)
        });
        let mut includes = carve::include::Includes::new(resolver);
        includes.file = v["includes"]["file"].as_str().map(str::to_owned);
        if let Some(depth) = v["includes"]["depth"].as_u64() { includes.depth = depth as usize; }
        if let Some(bytes) = v["includes"]["bytes"].as_u64() { includes.bytes = bytes as usize; }
        o.includes = Some(includes);
    }
    o
}

/// One request through the binding boundary (`carve::api::json::call`):
/// `Ok` with the result, or `Err` with the case record of a refusal.
fn call(c: &Value, name: &str, options: Value) -> Result<Value, Value> {
    let mut req = json!({"call": name, "options": options});
    if let Some(host) = c.get("host") { req["host"] = host.clone(); }
    if let Some(offset) = c.get("offset") { req["offset"] = offset.clone(); }
    if name == "importDocument" {
        req["from"] = c.get("importFormat").cloned().unwrap_or_else(|| json!("html"));
        req["source"] = c.get("input").unwrap_or(&c["html"]).clone();
    } else if c.get("tree").is_some() && !name.starts_with("parse") && !name.starts_with("format") {
        req["tree"] = c["tree"].clone();
    } else if let Some(hex) = c["inputBytes"].as_str() {
        let hex = hex.replace(' ', "");
        req["sourceBytes"] = (0..hex.len() / 2).filter_map(|i| u8::from_str_radix(hex.get(i*2..i*2+2)?, 16).ok()).collect();
    } else {
        req["source"] = json!(c["input"].as_str().or_else(|| c["source"].as_str()).unwrap_or(""));
    }
    invoke(req)
}

/// A refusal of a call made through the library, with the `path` and `reason` a layout case compares (C2-T-080).
fn layout_refusal(e: &carve::api::Error) -> Value {
    let mut out = json!({"accepted":false,"error":e.spec_name(),"message":e.to_string(),"path":e.path()});
    if let carve::api::Error::Layout { reason, .. } = e {
        out["reason"] = json!(reason.to_string());
    }
    out
}

fn invoke(req: Value) -> Result<Value, Value> {
    invoke_text(&req.to_string())
}

fn invoke_text(req: &str) -> Result<Value, Value> {
    let answer = match INCLUDES.with(|slot| slot.borrow().clone()) {
        Some(includes) => carve::api::json::call_with_includes(req, includes),
        None => carve::api::json::call(req),
    };
    let out = decode(&answer)?;
    match out.get("ok") {
        Some(ok) => Ok(ok.clone()),
        None => {
            let mut refused = json!({"accepted":false,"error":out["error"]["name"],
                "message":out["error"]["message"],"path":out["error"]["path"]});
            if let Some(diagnostics) = out["error"]["diagnostics"].as_array() {
                refused["diagnostics"] = Value::Array(diagnostics.clone());
            }
            // The fields of the error's row of data/errors.json (C2-T-080), where the engine writes them.
            for key in ["reason", "option", "profile", "limit", "from"] {
                if let Some(value) = out["error"].get(key) { refused[key] = value.clone(); }
            }
            Err(refused)
        },
    }
}

fn strip_positions(tree: &mut Value) {
    match tree {
        Value::Object(fields) => {
            fields.remove("pos");
            for value in fields.values_mut() { strip_positions(value); }
        }
        Value::Array(items) => for value in items { strip_positions(value); },
        _ => {}
    }
}

fn tree_from(source: &str) -> Result<Value, Value> {
    let mut tree = call(&json!({"input":source}), "parse", json!({}))?["tree"].clone();
    strip_positions(&mut tree);
    Ok(tree)
}

/// A call the engine head does not offer is refused at `/call`; the case is then unsupported, not failed.
fn offered(result: Result<Value, Value>, call: &str) -> Result<Value, Value> {
    match result {
        Err(refused) if refused["error"] == "CarveOptionError" && refused["path"] == "/call" =>
            Ok(json!({"unsupported":format!("{call} is not offered")})),
        other => other,
    }
}

/// applySourcePatch (C2-T-068) and applyReversibleTreePatch (C2-T-071), through the JSON boundary
/// so the harness also builds against engine heads without the library calls.
fn edit_patch_case(c: &Value, kind: &str) -> Result<Value, Value> {
    let source = c["input"].as_str().or_else(|| c["source"].as_str()).unwrap_or("");
    if kind == "source-patch" {
        let r = offered(invoke(json!({"call":"applySourcePatch","source":source,"patch":c["sourcePatch"]})), "applySourcePatch")?;
        return Ok(if r.get("unsupported").is_some() { r } else { json!({"carve": r["source"]}) });
    }
    let request = json!({"call":"applyReversibleTreePatch","tree":tree_from(source)?,
        "patch":c["reversiblePatch"],"direction":c["direction"]});
    let r = offered(invoke(request), "applyReversibleTreePatch")?;
    Ok(if r.get("unsupported").is_some() { r } else { json!({"tree": r["tree"]}) })
}

fn patch_case(c: &Value, kind: &str) -> Result<Value, Value> {
    let source = c["input"].as_str().or_else(|| c["source"].as_str()).unwrap_or("");
    if kind == "fingerprint" {
        // The JSON text goes to the engine as written, so its numbers keep their spelling (C2-A-219).
        if let Some(text) = c["json"].as_str() {
            return invoke_text(&format!(r#"{{"call":"treeFingerprint","tree":{text}}}"#));
        }
        return if c["of"] == "tree" {
            invoke(json!({"call":"treeFingerprint","tree":tree_from(source)?}))
        } else { call(c, "sourceFingerprint", json!({})) };
    }
    let tree = tree_from(source)?;
    if kind == "diff" {
        let after = tree_from(c["inputAfter"].as_str().unwrap_or(""))?;
        let patch = invoke(json!({"call":"diffTree","a":tree,"b":after}))?["patch"].clone();
        let applied = invoke(json!({"call":"applyPatch","tree":tree,"patch":patch}))?["tree"].clone();
        return Ok(json!({"patch":patch,"applies":applied == after}));
    }
    let mut request = json!({"call":"applyPatch","tree":tree,"patch":c["patch"]});
    if let Some(fingerprint_source) = c["fingerprintOf"].as_str() {
        request["fingerprint"] = invoke(json!({"call":"treeFingerprint","tree":tree_from(fingerprint_source)?}))?["fingerprint"].clone();
    }
    invoke(request)
}

/// C2-B-253: an equivalent pair compares trees without `pos`, `segments` and `srcByteLength`.
fn without_source_positions(v: Value) -> Value {
    match v {
        Value::Array(items) => Value::Array(items.into_iter().map(without_source_positions).collect()),
        Value::Object(map) => Value::Object(map.into_iter()
            .filter(|(k, _)| !["pos", "segments", "srcByteLength"].contains(&k.as_str()))
            .map(|(k, v)| (k, without_source_positions(v))).collect()),
        other => other,
    }
}

fn parse_options(v: &Value) -> Value {
    Value::Object(v.as_object().into_iter().flatten()
        .filter(|(k, _)| ["includes", "extensions", "headingIds"].contains(&k.as_str()))
        .map(|(k, v)| (k.clone(), v.clone())).collect())
}

/// Kinds and options the direct calls below cannot express: the writer, the
/// importer, migration, positions, standard extensions and host document transforms.
fn run_boundary(c: &Value, kind: &str) -> Result<Value, Value> {
    let opts = c.get("options").cloned().unwrap_or_else(|| json!({}));
    Ok(match kind {
        "format" | "write-example" => {
            let r = call(c, "formatWithDiagnostics", opts.clone())?;
            let mut out = json!({"carve": r["source"], "diagnostics": r["diagnostics"]});
            if kind == "write-example" {
                out["tree"] = call(c, "parse", parse_options(&opts))?["tree"].take();
                if c["expected"].get("html").is_some() {
                    out["html"] = call(c, "render", parse_options(&opts))?["html"].take();
                }
            }
            out
        }
        "write" if c.get("layout").is_some() => {
            // The boundary has no layout field (C2-W-001), so this case writes through the library.
            let refused = |e: carve::api::Error| layout_refusal(&e);
            let mut host = carve::api::Carve::default();
            let mut w = carve::api::WriteOptions::default();
            for ext in opts["extensions"].as_array().into_iter().flatten().filter_map(Value::as_str) {
                enable_standard(&mut host, ext).map_err(refused)?;
                #[cfg(carve_typed_extension_fields)]
                w.extensions.push(ext.parse().map_err(refused)?);
                #[cfg(not(carve_typed_extension_fields))]
                w.extensions.push(ext.to_owned());
            }
            // Deserializing reads the layout as a JSON value (carve-rs main) or as the checked
            // `SourceLayout` of carve-rs#5624, so the gate builds against both.
            w.layout = Some(serde_json::from_value(c["layout"].clone()).map_err(|e| {
                json!({"accepted":false,"error":"CarveLayoutError","message":e.to_string()})
            })?);
            let tree = decode_tree(&c["tree"].to_string()).map_err(refused)?;
            let r = host.write_with_diagnostics(&tree, &w).map_err(refused)?;
            json!({"carve": written_source(&r), "diagnostics": r.diagnostics})
        }
        "write" => {
            if c["expected"].get("refusal").is_some() {
                let r = call(c, "write", opts)?;
                return Ok(json!({"carve":r["output"]}));
            }
            let r = call(c, "writeWithDiagnostics", opts)?;
            json!({"carve": r["output"], "diagnostics": r["diagnostics"]})
        }
        "view" => json!({"tree": call(c, "renderView", opts)?["tree"].take()}),
        "import" => {
            let r = call(c, "importDocument", opts)?;
            json!({"tree": r["tree"], "carve": r["source"], "diagnostics": r["diagnostics"],
                "suppressed": r["suppressedDiagnostics"]})
        }
        "parse" => {
            let mut r = call(c, "parseWithDiagnostics", opts)?;
            let parse = r["diagnostics"].as_array().into_iter().flatten().filter(|d| d["channel"] == "parse").cloned().collect::<Vec<_>>();
            json!({"tree": r["tree"].take(), "diagnostics": parse,
                "suppressed": r["suppressedDiagnostics"]})
        }
        "layout" => {
            let mut r = call(c, "parseWithLayout", opts)?;
            json!({"tree": r["tree"].take(), "layout": r["layout"].take(),
                "diagnostics": r["diagnostics"].take()})
        }
        "lint" => json!({"diagnostics": call(c, "lint", opts)?["diagnostics"]}),
        "migrate" => {
            let mut r = call(c, "migrateTree", opts)?;
            json!({"tree": r["tree"].take(), "diagnostics": r["diagnostics"].take()})
        }
        "position" => {
            let r = call(c, "positionOf", opts)?;
            json!({"line": r["line"], "column": r["column"]})
        }
        _ => {
            let mut r = call(c, "renderWithDiagnostics", opts.clone())?;
            let mut out = json!({"html": r["html"].take(), "diagnostics": r["diagnostics"].take(), "suppressed": r["suppressedDiagnostics"]});
            if c.get("tree").is_none() { out["tree"] = call(c, "parse", parse_options(&opts))?["tree"].take(); }
            out
        }
    })
}

/// Whether every renderer of the case is a fixed `{ output, trustedRaw }`, which the boundary has no form for.
/// A mix with standard extensions stays on the boundary path, which reports it unsupported.
#[cfg(carve_structured_output)]
fn has_fixed_output(c: &Value) -> bool {
    // Only a plain render: host transforms, allowed losses and the other boundary-only options are not set here.
    c["kind"].as_str().is_none_or(|k| k == "render") && c.get("host").is_none()
        && c["options"].as_object().is_some_and(|o| o.keys().all(|k| !matches!(k.as_str(),
            "extensions" | "allowLosses" | "codeBlockRenderer" | "rules" | "platforms" | "includes")))
        && c["options"]["renderers"].as_object().is_some_and(|r| !r.is_empty() && r.values().all(|v| v.get("output").is_some()))
}

#[cfg(carve_structured_output)]
struct FixedOutput(Value);

#[cfg(carve_structured_output)]
impl carve::api::Renderer for FixedOutput {
    fn render(&self, _: &carve::api::ast::Node, _: &carve::api::RenderContext<'_>) -> Result<carve::api::Output, carve::api::Error> {
        carve::api::Output::from_value(&self.0)
    }
}

/// A supplied tree rendered by a host whose renderers return the fixed output of the case (C2-X-083 to C2-X-086).
#[cfg(carve_structured_output)]
fn fixed_output_case(c: &Value) -> Result<Value, carve::api::Error> {
    use carve::api::{Carve, Channel, Extension, ExtensionDeclaration};
    let mut host = Carve::new();
    for (name, choice) in c["options"]["renderers"].as_object().into_iter().flatten() {
        let version = c["tree"]["extensions"].as_array().into_iter().flatten()
            .find(|d| d["name"] == name.as_str())
            .and_then(|d| d["version"].as_str()).unwrap_or("1");
        host.register_extension(Extension::new(ExtensionDeclaration::new(name.clone(), version))
            .with_renderer(Channel::Interactive, FixedOutput(choice["output"].clone()))
            .with_renderer(Channel::BuildTime, FixedOutput(choice["output"].clone()))
            .with_trusted_raw(choice["trustedRaw"] == true))?;
    }
    let mut opts = options(&c["options"], c.get("files"));
    if let Some(prefix) = c["options"]["idPrefix"].as_str() { opts.id_prefix = prefix.into(); }
    let r = if c.get("tree").is_some() {
        host.render_tree_with_diagnostics(&decode_tree(&c["tree"].to_string())?, &opts)?
    } else {
        host.render_with_diagnostics(c["input"].as_str().unwrap_or(""), &opts)?
    };
    Ok(json!({"html": r.html, "diagnostics": r.diagnostics, "suppressed": r.suppressed_diagnostics}))
}

/// The Markdown, plain-text and ANSI exports (C2-T-003, C2-H-209), through the
/// boundary's `write` to an export target, which validates the options as the export reads them.
fn export_case(c: &Value) -> Result<Value, Value> {
    INCLUDES.with(|slot| *slot.borrow_mut() = options(&c["options"], c.get("files")).includes);
    let parsed = call(c, "parse", json!({}));
    INCLUDES.with(|slot| *slot.borrow_mut() = None);
    let tree = parsed?["tree"].take();
    let mut opts = c.get("options").cloned().unwrap_or_else(|| json!({}));
    // The parse alone reads the files of the case.
    if let (Some(_), Some(o)) = (c.get("files"), opts.as_object_mut()) {
        o.remove("includes");
    }
    let r = invoke(json!({"call":"writeWithDiagnostics","target":c["to"],"tree":tree,"options":opts}))?;
    Ok(json!({"output": r["output"], "diagnostics": r["diagnostics"]}))
}

/// The lint record `carve lint` reads, with the include cap of C2-T-024, which `carve::lint::lint` leaves to its callers.
fn lint_record(c: &Value, o: &Opts) -> Result<Value, Value> {
    let options = c["options"].as_object().into_iter().flatten()
        .filter(|(k, _)| ["extensions", "rules", "platforms", "headingIds"].contains(&k.as_str()))
        .map(|(k, v)| (k.clone(), v.clone())).collect();
    INCLUDES.with(|slot| slot.borrow_mut().clone_from(&o.includes));
    let answer = call(c, "lint", Value::Object(options));
    INCLUDES.with(|slot| *slot.borrow_mut() = None);
    Ok(answer?["diagnostics"].take())
}

fn run(c: &Value) -> Value {
    let kind = c["kind"].as_str().unwrap_or("render");
    let input = c["input"].as_str().or_else(|| c["source"].as_str()).unwrap_or("");
    if kind == "export" { return export_case(c).unwrap_or_else(|refused| refused); }
    let unhandled_option = c["options"].as_object().is_some_and(|values| values.keys().any(|name|
        !matches!(name.as_str(), "roundtrip" | "rawHtml" | "sections" | "smartTypography"
            | "sourceLines" | "strictLosses" | "headingIds" | "profile" | "mode"
            | "softBreak" | "allowLosses" | "maxLosses" | "social" | "urlPolicy"
            | "symbols" | "labels" | "includes" | "extensions" | "renderers"
            | "codeBlockRenderer")));
    if matches!(kind, "source-patch" | "reversible-patch") {
        return edit_patch_case(c, kind).unwrap_or_else(|refused| refused);
    }
    let boundary = matches!(kind, "format" | "write" | "write-example" | "import" | "migrate" | "position" | "diff" | "patch" | "fingerprint" | "layout" | "view")
        || (matches!(kind, "render" | "parse" | "lint") && (c["options"].get("extensions").is_some()
            || c["options"].get("codeBlockRenderer").is_some()
            || c["options"].get("maxLosses").is_some()
            || c["options"].get("allowLosses").is_some()
            || c["options"].get("strictLosses").is_some()
            || c["expected"].get("refusal").is_some()
            || c["expected"].get("suppressed").is_some()
            || unhandled_option
            || c.get("host").is_some()));
    #[cfg(carve_structured_output)]
    if has_fixed_output(c) { return fixed_output_case(c).unwrap_or_else(|e| layout_refusal(&e)); }
    if c["options"]["renderers"].as_object().is_some_and(|r| r.values().any(|v| v != "standard")) {
        // Let the JSON boundary accept renderer host options when the pinned engine offers them.
        // Its current renderers option takes only the string "standard".
        return run_boundary(c, kind).unwrap_or_else(|refused| {
            if refused["error"] == "CarveOptionError" && refused["path"] == "/renderers" {
                json!({"unsupported":"standard renderer host options are not offered"})
            } else { refused }
        });
    }
    // carve-rs#5633 types these options and changes the code-block callback's signature; through the
    // boundary they take the JSON form on every engine the gate builds.
    let typed_option = ["codeBlockRenderer", "allowLosses", "rules", "platforms"]
        .iter().any(|name| c["options"].get(name).is_some());
    if boundary && c.get("files").is_some() && (c.get("host").is_some() || kind == "view" || typed_option
        || (kind == "render" && c["options"].get("extensions").is_some())) {
        // Host transforms, render views and typed options run only through the boundary, so the case's files go in as its resolver.
        let mut case = c.clone();
        if let Some(options) = case["options"].as_object_mut() { options.remove("includes"); }
        INCLUDES.with(|slot| *slot.borrow_mut() = options(&c["options"], c.get("files")).includes);
        let result = run_boundary(&case, kind).unwrap_or_else(|refused| refused);
        INCLUDES.with(|slot| *slot.borrow_mut() = None);
        return result;
    }
    if boundary && c.get("files").is_none() {
        return if matches!(kind, "diff" | "patch" | "fingerprint") {
            patch_case(c, kind).unwrap_or_else(|refused| refused)
        } else { run_boundary(c, kind).unwrap_or_else(|refused| refused) };
    }
    if let Some(shift) = c["options"].get("headingShift").filter(|_| c.get("files").is_some()) {
        // options() reads the value unchecked, so the boundary refuses it first where the call does.
        let name = match kind { "parse" | "lint" => kind, "layout" => "parseWithLayout", _ => "render" };
        if let Err(refused) = invoke(json!({"call":name,"source":"","options":{"headingShift":shift}})) { return refused; }
    }
    if let Some(labels) = c["options"].get("labels").filter(|_| c.get("files").is_some() && kind == "render") {
        // As above: a typed `Labels` drops a key it does not know, which the boundary refuses.
        if let Err(refused) = invoke(json!({"call":"render","source":"","options":{"labels":labels}})) { return refused; }
    }
    let o = options(&c["options"], c.get("files"));
    match kind {
        "layout" => match carve::api::parse_with_layout(input, &parse_settings(&o)) {
            Ok(result) => match decode(&carve::api::encode_tree(&result.tree)) {
                Ok(tree) => json!({"tree":tree,"layout":result.layout,"diagnostics":result.diagnostics}),
                Err(error) => error,
            },
            Err(error) => json!({"accepted":false,"error":error.spec_name(),"path":error.path()}),
        },
        "layout-fixture" => {
            // The writer is the call that reads a supplied sidecar (C2-W-001); it gets the tree of the sidecar's source.
            let parsed = if let Some(hex) = c["input"].as_str() {
                let hex = hex.replace(' ', "");
                let bytes: Vec<u8> = (0..hex.len() / 2)
                    .filter_map(|i| u8::from_str_radix(hex.get(i * 2..i * 2 + 2)?, 16).ok())
                    .collect();
                carve::api::parse_with_layout(&bytes, &parse_settings(&o))
            } else {
                carve::api::parse_with_layout(c["layout"]["source"].as_str().unwrap_or(""), &parse_settings(&o))
            };
            let refused = |error: carve::api::Error| layout_refusal(&error);
            let result = match parsed { Ok(result) => result, Err(error) => return refused(error) };
            let mut w = carve::api::WriteOptions::default();
            // As in the write branch: the layout is a JSON value on carve-rs main and the checked `SourceLayout` of carve-rs#5624.
            w.layout = match serde_json::from_value(c["layout"].clone()) {
                Ok(layout) => Some(layout),
                Err(error) => return json!({"accepted":false,"error":"CarveLayoutError","message":error.to_string()}),
            };
            match carve::api::Carve::default().write_with_diagnostics(&result.tree, &w) {
                Ok(_) => json!({"accepted":true,"layout":result.layout}),
                Err(error) => refused(error),
            }
        }
        "render" | "include" | "parse" => {
            if c.get("inputBytes").is_some() || c["options"].get("extensions").is_some() {
                return json!({"unsupported":"case options need a resolver or host configuration"});
            }
            let tree = if c.get("tree").is_some() && kind == "render" {
                let rendered = decode_tree(&c["tree"].to_string())
                    .and_then(|tree| carve::api::render_tree_with_diagnostics(&tree, &o));
                return match rendered {
                    Ok(out) => json!({"html":out.html,"diagnostics":out.diagnostics,
                        "suppressed":out.suppressed_diagnostics}),
                    Err(error) => layout_refusal(&error),
                };
            } else { carve::tree_json(input, &o) };
            let tree = match decode(&tree) { Ok(tree) => tree, Err(error) => return error };
            if kind == "parse" {
                return match carve::api::parse_with_diagnostics(input, &parse_settings(&o)) {
                    Ok(parsed) => json!({"tree":tree,"diagnostics":parsed.diagnostics,
                        "suppressed":parsed.suppressed_diagnostics}),
                    Err(error) => json!({"accepted":false,"error":error.spec_name(),
                        "path":error.path()}),
                };
            }
            // The library call, as for parse: its entries hold every field, `includedBy` too (C2-T-020).
            let output = match carve::api::render_with_diagnostics(input, &o) {
                Ok(output) => output,
                Err(error) => return layout_refusal(&error),
            };
            let mut found = json!(output.diagnostics);
            if c["area"] == "examples" && c["expected"].get("diagnostics").is_some() {
                match (lint_record(c, &o), found.as_array_mut()) {
                    (Ok(Value::Array(lint)), Some(found)) => found.extend(lint),
                    (Err(refused), _) => return refused,
                    _ => {}
                }
            }
            json!({"tree":tree,"html":output.html,"diagnostics":found,
                "suppressed":output.suppressed_diagnostics})
        }
        "lint" => {
            let mut result = match lint_record(c, &o) { Ok(found) => json!({"diagnostics":found}), Err(refused) => return refused };
            if c["area"] == "examples" {
                result["tree"] = match decode(&carve::tree_json(input, &o)) { Ok(tree) => tree, Err(error) => return error };
            }
            result
        }
        "tree-fixture" => match decode(&carve::tree_json(input, &o)) {
            Ok(tree) => json!({"accepted":true,"tree":tree}),
            Err(error) => error,
        },
        "tree" | "refused-tree" | "supplied-tree" => {
            // The public decoder lifts envelope declarations onto the root (C2-A-013). The boundary's
            // decodeTree answers with the encoded tree, or with the fields of the error's row (C2-T-080).
            let source = c["json"].as_str().map(str::to_owned).unwrap_or_else(|| c["tree"].to_string());
            let mut request = json!({"call":"decodeTree","json":source});
            if let Some(annotations) = c.get("annotations") { request["annotations"] = annotations.clone(); }
            // C2-T-005: the registered extensions are what the reader knows.
            if let Some(extensions) = c["options"].get("extensions") { request["options"] = json!({"extensions": extensions}); }
            match invoke(request) {
                Ok(answer) => json!({"accepted":true,"tree":answer["tree"]}),
                Err(error) => error,
            }
        }
        "equivalent" => {
            if c["options"].get("extensions").is_some() {
                return json!({"unsupported":"case options need a host configuration"});
            }
            let first = match decode(&carve::tree_json(input, &o)) { Ok(tree) => tree, Err(error) => return error };
            let second = match decode(&carve::tree_json(c["equivalentInput"].as_str().unwrap_or(""), &o)) { Ok(tree) => tree, Err(error) => return error };
            json!({"applies": without_source_positions(first) == without_source_positions(second)})
        }
        _ => json!({"unsupported":format!("{kind} has no 0.2 Rust API")}),
    }
}

/// Some import fixtures nest deeper than the main thread's stack holds in a debug build.
fn main() {
    let replay = std::thread::Builder::new().stack_size(64 << 20).spawn(replay).expect("replay thread");
    if replay.join().is_err() {
        std::process::exit(101);
    }
}

fn replay() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).expect("read cases");
    let mut de = serde_json::Deserializer::from_str(&input);
    de.disable_recursion_limit();
    let cases = Value::deserialize(&mut de).expect("JSON cases");
    let output: Vec<Value> = cases.as_array().expect("case list").iter().map(run).collect();
    println!("{}", Value::Array(output));
}

#[cfg(test)]
mod tests {
    use super::{run, decode};
    use serde_json::json;

    #[test]
    fn lint_holds_back_include_entries_past_the_cap() {
        let input = "{{ a.crv }}\n\n".repeat(101);
        for files in [None, Some(json!({}))] {
            let mut case = json!({"kind":"lint", "input":input, "options":{}});
            if let Some(files) = files { case["files"] = files; }
            let output = run(&case);
            assert_eq!(output["diagnostics"].as_array().map(Vec::len), Some(100), "C2-T-024");
        }
    }

    #[test]
    fn lint_reads_fixture_files() {
        let output = run(&json!({"kind":"lint", "input":"{{ d.crv }}\n",
            "options":{"includes":{"file":"main.crv"}}, "files":{"d.crv":{"text":"[x][y]\n"}}}));
        assert_eq!(output["diagnostics"][0]["code"], "unresolved-reference-link", "{output}");
        assert_eq!(output["diagnostics"][0]["file"], "d.crv", "{output}");
    }

    #[test]
    fn render_reports_the_fields_a_parse_reports() {
        let files = json!({"b.crv":{"text":"x\n\n{{ gone.crv }}\n"}});
        let answer = |kind: &str, input: &str| run(&json!({"kind":kind, "input":input, "options":{}, "files":files}));
        let (render, parse) = (answer("render", "{{ b.crv }}\n"), answer("parse", "{{ b.crv }}\n"));
        assert_eq!(render["diagnostics"][0], parse["diagnostics"][0], "C2-T-020");
        assert_eq!(render["diagnostics"][0]["includedBy"], json!([{"range":{"startOffset":0,"endOffset":11}}]), "{render}");
        let render = answer("render", &"{{ gone.crv }}\n\n".repeat(101));
        let failed = render["diagnostics"].as_array().into_iter().flatten().filter(|d| d["code"] == "include-not-found").count();
        // One include entry past the cap of C2-T-024 and one loss past that of C2-H-205.
        assert_eq!((failed, &render["suppressed"]), (100, &json!(2)));
    }

    #[test]
    fn host_transforms_run_with_fixture_files() {
        let output = run(&json!({
            "kind":"render", "input":"{{ d.crv }}\n", "options":{},
            "files":{"d.crv":{"text":"{$x}: Hi\n"}},
            "host":{"documentTransforms":[{"name":"sample.a","after":"/children/0",
                "insert":{"type":"paragraph","children":[{"type":"text","value":"e"}]}}]}
        }));
        assert_eq!(output["html"], "<p>e</p>", "{output}");
    }

    #[test]
    fn tree_case_returns_the_decoded_envelope_document() {
        let envelope = r#"{"astVersion":"3.0","extensions":[{"name":"x.b","version":"1","required":false,"slots":[]}],
            "document":{"type":"document","astVersion":"3.0","children":[]}}"#;
        let output = run(&json!({"kind":"tree", "json":envelope, "options":{}}));
        assert_eq!(output["tree"]["type"], "document", "{output}");
        assert_eq!(output["tree"]["extensions"][0]["name"], "x.b", "{output}");
    }

    #[test]
    fn host_code_renderer_reaches_the_rust_boundary() {
        let output = run(&json!({
            "kind":"render", "input":"```ts\nx\n```\n",
            "options":{"codeBlockRenderer":{"syntax":"ts","result":"<pre>{syntax}:{default}</pre>"}}
        }));
        assert!(output["html"].as_str().unwrap().starts_with("<pre>ts:<pre>"), "{output}");
    }

    #[test]
    fn strict_write_refusal_keeps_its_loss_diagnostic() {
        let tree = json!({"type":"document","astVersion":"3.0","lang":"de","children":[]});
        let output = run(&json!({"kind":"write","tree":tree,
            "expected":{"refusal":{"error":"CarveWriteError"}}}));
        assert_eq!(output["error"], "CarveWriteError");
        assert_eq!(output["diagnostics"][0]["code"], "field-unspellable");
    }

    #[test]
    fn host_code_renderer_with_files_refuses_nontext_result() {
        let output = run(&json!({
            "kind":"render", "input":"```ts\nx\n```\n", "files":{},
            "options":{"codeBlockRenderer":{"syntax":"ts","result":7}}
        }));
        assert_eq!(output["error"], "CarveOptionError");
        assert_eq!(output["path"], "/codeBlockRenderer");
    }

    #[test]
    fn host_code_renderer_with_files_keeps_inserted_literal_tokens() {
        let output = run(&json!({
            "kind":"render", "input":"```ts\n{syntax}\n```\n", "files":{},
            "options":{"codeBlockRenderer":{"syntax":"ts","result":"{default}"}}
        }));
        assert!(output["html"].as_str().unwrap().contains("{syntax}"), "{output}");
    }

    #[test]
    fn refused_option_is_reported_with_its_type_and_path() {
        let output = run(&json!({
            "kind":"render", "input":"a", "options":{"alignTables":true},
        }));
        assert_eq!(output["error"], "CarveOptionError");
        assert_eq!(output["path"], "/alignTables");
    }

    #[test]
    fn export_passes_a_zero_heading_shift_so_ansi_refuses_it() {
        let output = run(&json!({"kind":"export", "to":"ansi", "input":"= A\n", "options":{"headingShift":0}}));
        assert_eq!(output["error"], "CarveOptionError");
        assert_eq!(output["path"], "/headingShift");
    }

    #[test]
    fn invalid_heading_shift_is_refused_not_dropped() {
        for (kind, shift) in [("export", json!(-1)), ("export", json!(256)), ("render", json!(6)), ("parse", json!(1))] {
            let output = run(&json!({"kind":kind, "to":"markdown", "input":"= A\n", "files":{},
                "options":{"headingShift":shift}}));
            assert_eq!(output["error"], "CarveOptionError", "{kind} {shift}: {output}");
            assert_eq!(output["path"], "/headingShift", "{kind} {shift}: {output}");
        }
    }

    #[test]
    fn heading_shift_reaches_a_render_with_files() {
        let output = run(&json!({"kind":"render", "input":"{{ a.crv }}\n", "files":{"a.crv":"= A\n"},
            "options":{"headingShift":1, "includes":{"file":"main.crv"}}}));
        assert!(output["html"].as_str().unwrap().contains("<h2>A</h2>"), "{output}");
    }

    #[test]
    fn deep_tree_json_is_not_lost_at_the_adapter_boundary() {
        let nested = (0..180).fold(String::from("{\"type\":\"text\",\"value\":\"x\"}"),
            |node, _| format!("{{\"type\":\"strong\",\"children\":[{node}]}}"));
        let source = format!("[{nested}]");
        assert!(decode(&source).unwrap().is_array());
    }

    #[test]
    fn deep_engine_answer_is_read_not_nulled() {
        std::thread::Builder::new()
            .stack_size(8 << 20)
            .spawn(|| {
                let depth = 150;
                let html = format!("{}<p>x</p>{}", "<blockquote>".repeat(depth), "</blockquote>".repeat(depth));
                let output = run(&json!({"kind":"import", "html":html}));
                assert_eq!(output["carve"], format!("{}x\n", "> ".repeat(depth)), "{output}");
            })
            .expect("spawn deep readiness test")
            .join()
            .expect("deep readiness test panicked");
    }

    #[test]
    fn unreadable_engine_answer_is_a_harness_error() {
        let error = decode("{\"ok\":").unwrap_err();
        assert_eq!(error["error"], "HarnessError");
        assert!(error["message"].as_str().unwrap().starts_with("engine answer is not readable JSON"), "{error}");
    }
}

/// `decode_tree` takes the JSON text alone on carve-rs main and a trailing `&TreeReadOptions`
/// after carve-rs#5631; the gate builds both, so the call is made to fit either signature.
fn decode_tree(json: &str) -> Result<carve::api::Tree, carve::api::Error> {
    type Decoded = Result<carve::api::Tree, carve::api::Error>;
    struct Bare;
    struct WithOptions;
    trait Decode<M> {
        fn decode(&self, json: &str) -> Decoded;
    }
    impl<F: Fn(&str) -> Decoded> Decode<Bare> for F {
        fn decode(&self, json: &str) -> Decoded {
            self(json)
        }
    }
    impl<F: for<'o> Fn(&str, &carve::api::TreeReadOptions<'o>) -> Decoded> Decode<WithOptions> for F {
        fn decode(&self, json: &str) -> Decoded {
            self(json, &carve::api::TreeReadOptions::default())
        }
    }
    fn run<M>(call: impl Decode<M>, json: &str) -> Decoded {
        call.decode(json)
    }
    run(carve::api::decode_tree, json)
}
