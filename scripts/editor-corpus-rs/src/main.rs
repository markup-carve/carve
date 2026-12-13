//! The carve-rs adapter of the editor JSON host corpus (scripts/editor-corpus.mjs): reads the cases on stdin and
//! prints, per case, the save to Carve, the load of that source and the second save.

use std::io::{self, Read};

use carve::api::prosemirror::{ProseMirrorOptions, from_prosemirror, to_prosemirror};
use carve::api::{Carve, Error, ParseOptions, WriteOptions};
use serde_json::{Value, json};

fn save(carve: &Carve, doc: &str, options: &ProseMirrorOptions) -> Result<(String, Vec<Value>), Error> {
    let import = from_prosemirror(carve, doc, options)?;
    let ignored = import
        .ignored
        .iter()
        .map(|item| json!({"path": item.path, "type": item.node_type, "attribute": item.attribute}))
        .collect();
    Ok((carve.write(&import.tree, &WriteOptions::default())?, ignored))
}

/// The case's save, load and second save; an error names the step that threw.
fn round_trip(carve: &Carve, case: &Value) -> Result<Value, (&'static str, Error)> {
    let options = ProseMirrorOptions::from_json(&json!({"mapping": case["mapping"]})).map_err(|e| ("save", e))?;
    let (saved, ignored) = save(carve, &case["doc"].to_string(), &options).map_err(|e| ("save", e))?;
    let loaded = carve
        .parse(&saved, &ParseOptions::default())
        .and_then(|tree| to_prosemirror(&tree, &options))
        .map_err(|e| ("load", e))?
        .json();
    let (saved2, _) = save(carve, &loaded, &options).map_err(|e| ("save2", e))?;
    let reloaded: Value = serde_json::from_str(&loaded).unwrap_or(Value::Null);
    Ok(json!({"id": case["id"], "saved": saved, "reloaded": reloaded, "saved2": saved2, "ignored": ignored}))
}

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).expect("read the cases");
    let mut decoder = serde_json::Deserializer::from_str(&input);
    decoder.disable_recursion_limit();
    let cases: Value = serde::Deserialize::deserialize(&mut decoder).expect("JSON cases");
    let carve = Carve::new();
    let rows: Vec<Value> = cases
        .as_array()
        .expect("a case list")
        .iter()
        .map(|case| {
            round_trip(&carve, case).unwrap_or_else(|(stage, error)| {
                json!({"id": case["id"], "stage": stage, "error": error.to_string()})
            })
        })
        .collect();
    println!("{}", Value::Array(rows));
}
