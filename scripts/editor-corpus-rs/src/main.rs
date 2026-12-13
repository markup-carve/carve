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

fn round_trip(carve: &Carve, case: &Value) -> Result<Value, Error> {
    let options = ProseMirrorOptions::from_json(&json!({"mapping": case["mapping"]}))?;
    let (saved, ignored) = save(carve, &case["doc"].to_string(), &options)?;
    let loaded = to_prosemirror(&carve.parse(&saved, &ParseOptions::default())?, &options)?.json();
    let (saved2, _) = save(carve, &loaded, &options)?;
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
        .map(|case| round_trip(&carve, case).unwrap_or_else(|error| json!({"id": case["id"], "error": error.to_string()})))
        .collect();
    println!("{}", Value::Array(rows));
}
