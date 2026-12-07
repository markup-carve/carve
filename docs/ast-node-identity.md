---
description: Authored ids, generated heading ids and node identity in editing tools.
---

# Node identity in parsed document JSON

An RFC 6901 pointer into the [parsed document JSON](/ast-json) addresses a node in one tree. It stops addressing the same node the moment a sibling is inserted before it. That is enough for a single patch, and not enough for anything that has to survive an edit: a comment anchored to a paragraph, a collaborator's cursor, or an incremental reparse that asks which nodes are still the same nodes.

Carve 0.1 offered an optional node identity sidecar for this. **Since Carve 0.2.1 (AST 3.0) every node has an optional core `id` field for a host supplied node id.** There is no identity sidecar, and parsing generates no ids. This page explains the field and its edit behavior.

## Ids in the tree are not node identity

A tree also carries two authored or derived kinds of id, and neither identifies a node across edits:

- `attrs.id` is the id the author wrote, as in `{#intro}`. It belongs to the document, survives a canonical write, and renders as an HTML anchor. The first node with a given id wins, and the parser reports each later one as `duplicate-id`.
- `generatedId` on a heading is a resolution result: the id the renderer gives a heading without an authored id. It depends on every heading before it, because a repeated slug gets a `-2` or `-3` suffix, so inserting a heading can change the `generatedId` of every heading after it. A renderer recomputes it and never reads it from a supplied tree.

```crv
= Setup

{#intro}
= Setup
```

```json
{"children":[{"type":"text","value":"Setup"}],"generatedId":"Setup","level":1,"type":"heading"}
{"attrs":{"id":"intro"},"children":[{"type":"text","value":"Setup"}],"level":1,"type":"heading"}
```

Neither can serve as an editor's handle for a node: one is authored content that the user may change or delete, and the other moves when the document around it changes.

## The `id` field

The host supplies a nonempty string in the `id` field of any node. No declaration is needed. Ids must be unique within one tree. The id belongs to the node, so adding a sibling before it changes the node's path but not its id.

```json
{
  "type": "document",
  "astVersion": "3.0",
  "children": [
    {
      "type": "paragraph",
      "id": "p-17",
      "children": [{ "type": "text", "value": "First." }]
    }
  ]
}
```

`encodeTree` and `decodeTree` keep the value. `applyPatch` keeps it when a patch changes an inner field or moves the whole node. A patch that removes or replaces the node drops its old id unless the replacement carries it. Two nodes with the same id are refused.

An editing session that reparses with a prior tree carries an id when it can match the old node uniquely to the new node. A node with unchanged source bytes, type and matched parent remains the same node when a sibling is inserted before it. The session leaves unmatched or ambiguous nodes without an old id until the host supplies one. A plain `parse` call has no prior tree and produces no ids. Equal text, path, position, authored `attrs.id`, or heading `generatedId` alone does not establish a match.

Tree equality compares `id`. HTML rendering and Carve writing ignore them without a loss report. Writing source followed by an ordinary reparse loses the ids. [Annotation ranges](/ast-annotation-ranges) anchor text spans rather than nodes.

## Changed in 0.2.1

Carve 0.2.0 kept the id in a declared `carve.identity` data namespace, as `data["carve.identity"].id`. AST 3.0 makes it the core `id` field, and a 3.0 reader refuses both a 2.x tree and a `carve.identity` declaration. Move stored trees with `carve migrate-ast` or `migrateTree`; the upgrade guide below lists the rows.

## Editor sessions in the reference engine

The JavaScript reference engine also exports `createEditorSession`, which keeps a source document and its tree in step and returns an identity record in the 0.1 shape. That record is an engine feature, separate from the `id` field; other engines need not offer the same session API.

```js
import { createEditorSession } from '@markup-carve/carve'

const session = createEditorSession('= Title\n\nFirst.\n\nSecond.\n')
const before = session.snapshot()
const after = session.update([{ from: 9, to: 9, insert: 'New.\n\n' }])
```

Before the edit, `before.identity` is:

```json
{"version":1,"session":"b312c563-c08d-4fc7-b561-efc9fc5a38e5","nodes":[{"id":"n0","path":""},{"id":"n1","path":"/children/0"},{"id":"n2","path":"/children/0/children/0"},{"id":"n3","path":"/children/1"},{"id":"n4","path":"/children/1/children/0"},{"id":"n5","path":"/children/2"},{"id":"n6","path":"/children/2/children/0"}]}
```

Inserting a paragraph before `First.` gives `after.identity`:

```json
{"version":1,"session":"b312c563-c08d-4fc7-b561-efc9fc5a38e5","nodes":[{"id":"n0","path":""},{"id":"n1","path":"/children/0"},{"id":"n2","path":"/children/0/children/0"},{"id":"n7","path":"/children/1"},{"id":"n8","path":"/children/1/children/0"},{"id":"n3","path":"/children/2"},{"id":"n4","path":"/children/2/children/0"},{"id":"n5","path":"/children/3"},{"id":"n6","path":"/children/3/children/0"}]}
```

`First.` keeps `n3` and moves from `/children/1` to `/children/2`; the new paragraph gets fresh ids. `after.changedPaths` lists the paths whose content or position changed. A host anchored to `n3` follows it by looking up its new path.

The rules a host relies on:

- **The id is the handle and the path is only where it sits now.** Re-read the identity record after every update and never carry a path across an edit.
- **A missing id means the node is gone.** A node the session no longer recognizes has no entry, and there is no tombstone. Changing a node's own text also counts: editing `= Title` to `= Heading` gives the heading a new id.
- **Ids are scoped to one session.** Within a session an id is never given to a different node. `session` is an opaque token; two records with different `session` values share no ids, whatever their strings look like. A new session, or a reparse of written source, mints new ids.
- **Offsets are UTF-16.** `update` takes `{ from, to, insert }` changes in JavaScript string offsets, and `snapshot().nodes` maps each path to a UTF-16 range with marker tokens for highlighting. Tree `pos` values stay in UTF-8 bytes. An invalid range throws `EditorChangeError` and applies nothing.
- **The record carries no spans and no file paths.** A node's source range is its `pos`, or the session's `nodes` map.

## Changed since 0.1

- The node identity sidecar and its schema `ast-node-identity-schema.json` are 0.1 only. A 3.0 reader checks the `id` field instead.
- `readNodeIdentity` and the other 0.1 identity helpers have no 0.2 counterpart.
- A heading's generated id moved from `attrs.id` to `generatedId`, so `attrs.id` now holds only authored ids.

**Specification (external):** [AST: tree and sidecars](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#tree-and-sidecars), [attributes](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#attributes), [resolution results](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#resolution-results), [standard data namespaces](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#standard-data-namespaces), [node identity](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#node-identity), [migration](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#migration), [upgrade guide: AST 2.0 to 3.0](https://github.com/markup-carve/carve/blob/main/spec/0.2/UPGRADING.md#part-4-tree-consumers-ast-20-to-30-021), [upgrade guide: JavaScript API](https://github.com/markup-carve/carve/blob/main/spec/0.2/UPGRADING.md#javascript-api).
