# Carve 0.2: extensions

Status: part of Carve 0.2.0. The extension interfaces are frozen as of 0.2.1; the standard extensions catalog stays open for additions. See `STATUS.md`.

This document defines the extension interface for Carve 0.2.0.

## Registration and matching

**C2-X-001** An extension is a versioned behavior identified by a qualified name under C2-A-123.

**C2-X-002** A producer declares each qualified extension it uses on the root or envelope with a name, a version, a required or optional flag and an ordered `slots` list of distinct names.

**C2-X-003** A reader refuses a required extension whose name or version it does not implement.

**C2-X-004** A reader preserves an unknown optional extension and uses its core fallback.

**C2-X-005** The matcher claims only an existing core node after core source parsing has finished.

**C2-X-006** An inline matcher claims `:name[content]{attributes}` under C2-I-094 by its source name.

**C2-X-007** The inline matcher receives the source name, parsed inline children and parsed attributes, and also the claimed core node itself, read-only, and its source record (C2-X-024), which the extension node it makes may keep as its `source`.

**C2-X-008** A block div matcher claims a `div` by the name after its opener run under C2-B-119.

**C2-X-009** The div matcher receives that name, the quoted title, the bracket label, parsed attributes and parsed body blocks, and also the claimed core node itself, read-only, and its source record (C2-X-024), which the extension node it makes may keep as its `source`.

**C2-X-010** A block fence matcher claims a `code_block` by the language on its opener.

**C2-X-011** The fence matcher receives that language, the title, the bracket label, parsed attributes and the code text value, and also the claimed core node itself, read-only, and its source record (C2-X-024), which the extension node it makes may keep as its `source`.

**C2-X-080** A block leaf matcher claims a `leaf_extension` by its name (C2-B-238) and receives that name, the parsed label as inline children and the parsed attributes, and also the claimed core node itself, read-only, and its source record (C2-X-024), which the extension node it makes may keep as its `source`.

**C2-X-012** A name without a declared and enabled matcher stays the core node that the parser built: an inline source extension, a leaf extension, a div with its first class, or a code block.

**C2-X-013** An extension adds no sigil, line shape or delimiter in 0.2.0.

**C2-X-014** Two enabled matchers cannot claim one core node; registration of such a pair fails before parsing.

## Transformation and carriage

**C2-X-015** A transform maps one claimed core node to one extension node of the same inline or block role. It may place further extension nodes that it produces inside the slots of that node, as the tabs transform places each `carve.tab` (C2-X-039).

**C2-X-016** A transform leaves every core node outside its claimed node unchanged.

**C2-X-017** A transform reads only the claimed node and its descendants.

**C2-X-018** The extension node carries the declared qualified name and version, with the same version as its declaration.

**C2-X-019** `props` is a JSON object whose keys and value types are defined by the extension's registered schema.

**C2-X-020** `slots` is an object of named child lists. The registered extension schema fixes each slot's content kind. The root or envelope declaration names the slots in order, including slots absent from a node. A slot name is a lowercase identifier and has no number suffix that encodes position. Repeated children form an ordered list in one slot. A walker visits slots in declaration order without a registry. A validator refuses a slot the declaration does not name.

**C2-X-021** `payload` is an optional list of alternatives with a nonempty format and a non-null JSON value under C2-A-122.

**C2-X-022** `fallback` is mandatory for every qualified extension node. It is core content of the node's own role, block or inline: it contains no extension node and validates as core content.

**C2-X-023** A reader without the extension resolves, renders and writes the fallback as core content, except where the Carve writer has a source form under C2-X-027. A writer without the extension writes that source form only when the written text parses back to one core node of that form and name whose canonical content is `body`, and otherwise writes the fallback and reports `structure-unspellable`. For this comparison the canonical content has each hard-break block in the form the written text gives it, opener or class form (C2-W-081); every other spelling is the canonical one. The source form it writes reports no loss: it reads back as that core node, which a reader with the extension claims again, and it is an exception to the equality of C2-W-002. The source form is written only where the title of that core node also gives the `title` of the record (C2-X-026).

**C2-X-024** A source transform carries a `source` record with `form`, `name`, canonical `body` text, and any quoted title or bracket label, plus the core node's attributes on the extension node. The class a div takes from its name (C2-B-119) is no attribute of the extension node: `{#t .k}` above `:::: tabs` gives the attributes `id` `t` and the class `k`. Where the fallback is the claimed core node, it is that node without these attributes, which the extension node holds, so the fallback HTML of C2-X-035 writes each of them once.

**C2-X-025** `source.form` is `inline`, `leaf`, `div` or `fence`, and `source.name` is the claimed source name. A reader refuses a `source.name` that no matcher of its form can claim: for `div` a name that makes no plain div (C2-B-127), for `fence` a language that opens no `code_block`, for `inline` and `leaf` a name that is no inline extension name (C2-I-094).

**C2-X-026** `source.body` is the canonical Carve spelling of the claimed node's content, without its opener, closer or attached outer attributes. For a div, `source.title` is the canonical Carve spelling of the title as it stands between the quotes of the opener (C2-B-120). So `::: details "The *big* one"` gives `The *big* one`. For a fence it is the text of the title.

**C2-X-027** A Carve writer with a source record writes the canonical `:name[body]`, `::name[body]`, colon-run div or fenced code block form under C2-W-039 and C2-W-040 and writes the extension node's attributes in the core attribute form.

**C2-X-028** A Carve writer without a source record writes the fallback and reports `structure-unspellable` at the extension node.

**C2-X-029** A transform gives the same node for the same claimed core node, extension version and configuration.

**C2-X-088** A claimed core node that its transform keeps stays core. The result of a claim may hold the claimed node, or a copy of it, in its children or its slots, at any depth. No matcher claims that node again there. A copy is a node that is equal to the claimed node under C2-A-161 and has the same source record (C2-X-024), unless the positions of the two name different files. The nodes are compared as they were before a claim replaced a node inside them. The rule holds for every claim whose result holds the node, not only for the innermost one, so two extensions whose results hold each other's claimed node end at the first node that repeats. The nodes inside the kept node are claimed as usual.

With a transform of `:foo` that returns an `o.x` node with the claimed node as its child, `a :foo[b]` gives this tree:

```text
paragraph
  text "a "
  inline_extension o.x
    inline_extension foo
      text "b"
```

**C2-X-089** A core node that a transform built in the children or slots of its result is claimed as a node of the source is, unless C2-X-088 keeps it core. The fallback of an extension node is never claimed (C2-X-022). The claims of built nodes, each in the result of the one before, are counted from the last claim of a source node. When 32 of them follow in a row (`extension_claims`), the transform of that source node has failed as in C2-X-050: the source node stays core, nothing of its result stays, and the engine reports `extension-transform-failed` naming the extension that claimed it. A claim of a claimable node inside the source node, or of a copy of one, is not counted and starts the count again, so nested claimable nodes of the source never reach the limit.

No conformance case covers C2-X-088 and C2-X-089: a case cannot register a claim transform of its own, and no catalog extension keeps its claimed node or builds a node that is claimed again.

**C2-X-030** A reader refuses more than 32 nested unqualified inline extension nodes along `children` used as fallback under C2-A-124, or more than 8 MiB of decoded payload on one extension node under C2-A-132. The nesting bound counts only that path, the `children` of unqualified inline extension nodes: a qualified fallback holds no extension node (C2-X-022), so it nests none.

**C2-X-031** A reader refuses a `source.body` longer than 8 MiB in UTF-8 bytes and a qualified extension nesting depth greater than 32 through slots or children.

## Resolution, rendering and equality

**C2-X-032** Resolution visits one view of an extension node: its `children` and named slots when a renderer is registered in the selected mode's channel (C2-X-033, C2-X-052) for its name and version or for an extension node whose slots hold it, and the profile admits the node (C2-H-163), and its fallback otherwise. C2-X-082 adds the caption of a claimed code block. So a node the profile degrades is resolved in its fallback, which its degraded form writes (C2-H-165). Validation and the limits visit all of them. Resolution does not execute or inspect props, payload or source text.

**C2-X-033** A host registers a renderer by qualified name and version. The renderer receives the node and a render host. The render host has these members and no others, named in each engine's casing: `blocks(nodes, depth?)` and `inlines(nodes)`, which return a `content` output node for a resolved child list (C2-X-083); `plainText(nodes)`, which returns the plain text of nodes as C2-H-143 reads it; `attributes(node, { block?, bare?, style? })`; `nextId(prefix, writtenSuffixes?)`, which returns a generated id; and the values `labels` (C2-H-125), `profile`, `urlPolicy`, `mode` (C2-H-122), `sourceLines`, the effective boolean render option, `blockDepth`, the current block indent in two-space units (C2-H-042), and `captioned`, which is true where the host writes the output inside the `<figure>` of a claimed code block's caption (C2-X-082). `attributes` returns the attributes for an element as an ordered list of name and value pairs (C2-X-083), in core writer order: `block: true` appends a generated `data-source-line` last when `sourceLines` is on and the node has a position; `bare: true` omits the node's authored id, classes and key-value attributes, so a synthesized row or row group can take only that generated line. With `style`, the helper merges the generated style declarations with an authored `style` into one attribute, at the authored key's position and with the value order of C2-H-009; without an authored `style` it gives the generated attribute in the order of C2-H-009. The authored attributes it gives have passed the filters of C2-H-161 and C2-H-162.

**C2-X-034** An extension renderer returns structured output, one output node of C2-X-083, which the host checks under C2-X-084 and serializes under C2-X-085. The host escapes every text and attribute value, applies the attribute and URL filters, the character replacement of C2-H-176 and the `idPrefix` mapping of C2-H-223, and reads the ids the output writes (C2-X-079). The only HTML the host writes unread is a `raw` output node of a renderer registered with `trustedRaw` (C2-X-086). A renderer is still host code, which runs in the engine's process; a host that renders untrusted documents registers no renderer with `trustedRaw` that it does not trust.

**C2-X-083** An output node is one of five kinds, each an object with a `type` field: an `element` with a `name`, an optional list `attributes` of `[name, value]` pairs whose value is a string or `true`, and an optional list `children` of output nodes; a `text` with a string `value`; a `fragment` with a list `children` of output nodes; a `content` with a list `nodes` of tree nodes, a boolean `block` and an optional count `depth`; and a `raw` with a string `html` (C2-X-086). An element is written as `<name`, each attribute, `>`, its children and `</name>`; a text as its value, escaped as core text (C2-H-002); a fragment as its children in order. An attribute whose value is `true` is written as its bare name, as `checked`; a string value is written as `name="value"`, escaped as a core attribute value (C2-H-003), so `""` writes `open=""`. The nodes of a `content` node are core or extension tree nodes of the role it names, rendered with every check of the core renderer, the profile, the URL policy and extension renderers included (C2-X-036), as `blocks(nodes, depth)` or `inlines(nodes)` writes them. This JSON spelling is the one of a binding that crosses a JSON boundary and of the conformance corpus; an engine may give each kind a typed constructor.

| `type` | fields | written as |
| --- | --- | --- |
| `element` | `name`; `attributes`, optional; `children`, optional | `<name`, each attribute, `>`, the children and `</name>` |
| `text` | `value` | the value, escaped |
| `fragment` | `children` | the children in order |
| `content` | `nodes`; `block`; `depth`, optional | the core HTML of the nodes |
| `raw` | `html` | the string unchanged (C2-X-086) |

**C2-X-084** The host checks the whole output before it writes any of it. The output fails the check when a value is not an output node of C2-X-083, a field has the wrong type, an element name is not an ASCII letter followed by ASCII letters, digits and hyphens, an attribute name is not an ASCII letter or `_` followed by ASCII letters, digits, `-`, `_`, `.` and `:`, an element has two attributes with the same name compared without ASCII case, a void element (`area`, `base`, `br`, `col`, `embed`, `hr`, `img`, `input`, `link`, `meta`, `source`, `track` and `wbr`) has children, a `content` node holds a node of the wrong role, or a `raw` node comes from a renderer registered without `trustedRaw`. It fails too when an element name, compared without ASCII case, is one whose content or effect the host cannot check: `animate`, `applet`, `base`, `embed`, `frame`, `frameset`, `iframe`, `link`, `meta`, `noembed`, `noframes`, `noscript`, `object`, `plaintext`, `script`, `set`, `style`, `template`, `title` and `xmp`. Output that fails the check is a failed renderer under C2-X-050: nothing of it is written. Output nested deeper than 256 output nodes, the nodes of a `content` node not counted, fails the check too.

**C2-X-092** The nodes of a `content` node can call renderers again (C2-X-083). The calls that run inside each other this way in one render are counted, the outermost as 1, and at most 256 of them nest (`extension_renders`). A call that would stand deeper is not made. Its renderer has failed under C2-X-050: the node writes its fallback, and `extension-renderer-failed` is reported. Until the outermost call ends, no renderer is called for that node inside a call for the same node, so a further use of it there writes the fallback too. Only the same object is the same node here: a copy, or a node that the host reads from JSON output, is another node. So a renderer whose `content` node holds the node it was called for, or a node that leads back to it, ends at the limit.

**C2-X-085** The host writes an output node that passes the check with no whitespace of its own: line breaks and indentation come only from `text` nodes, from `content` nodes and from `raw` nodes. A void element has no end tag and no slash. On every element the filters of the core apply to the attributes: a name of `dropped_attributes` is not written (C2-H-161); `href`, `xlink:href`, `src`, `action`, `poster`, `cite` and the attributes of `url_list_attributes` are URL sinks under C2-H-159 and C2-H-160, so a failed destination is written empty and reported with `destination-denied`, and only the `src` of the `imgFence` image passes its `data:` URL there (C2-H-159, C2-X-059); a `style` value is tested as an authored `style` (C2-H-162). Other values are text, as a value the core renderer takes from text, and are not tested. An `id`, an id reference and a `name` take the `idPrefix` mapping of C2-H-223, so a renderer writes them unprefixed. The tabs output of C2-X-043, as the standard renderer returns it, is the `div` element with its `input`, `label` and panel `div` children, each panel holding a `content` node of its `body` slot.

**C2-X-086** A host registers a renderer with the flag `trustedRaw`, false by default, when it vouches for the HTML of the renderer's `raw` nodes, such as the output of a diagram or math build function the host gives (C2-X-061). The host writes the `html` of a `raw` node unchanged: no escaping, filter, character replacement or `idPrefix` mapping applies to it, and its ids are not read. A renderer keeps the raw part as small as it can and writes the elements around it as `element` nodes, so their attributes are still filtered and mapped. Among the standard renderers, the build-time renderers of the diagram extensions and of `carve.mathBlock` are registered with `trustedRaw` for the build output, and the fenced renderers of C2-X-071 for the code text, which they escape as `&` and `<` only, and for the `script` element of `chart` and `vega-lite`, the renderers of `carve.tableChart` for the same element and for the build output (C2-X-091), and the `imgFence` renderer under `allowInline` for its sanitized `<svg>` (C2-X-090); every other standard renderer returns no `raw` node. The `rawHtml` render option (C2-H-127) is a separate switch for the raw HTML of the document: it neither sets nor needs this flag.

**C2-X-087** An extension renderer writes HTML only. The Markdown, plain-text and ANSI exports (C2-T-003) read no `renderers` option, which is a render option (C2-H-123, C2-H-137): they write an extension node's fallback as core content, and the Carve writer writes its source form or fallback (C2-X-023, C2-X-027, C2-X-028).

**C2-X-050** A host transform or renderer exception does not escape the engine. When a transform throws, the engine retains the claimed core node and reports a diagnostic that names the extension. When a renderer throws, or returns output that fails the check of C2-X-084, the engine renders the extension fallback and reports `extension-renderer-failed` naming the extension. That fallback is written unresolved, since resolution visited the slots (C2-X-032): its references, footnote references and cross-references render as unresolved text (C2-H-085, C2-H-086) and its headings carry no generated id, except in the caption of a claimed code block (C2-X-082), and the diagnostic says that the fallback was written unresolved. The size of the `html` of a `raw` node is the host's responsibility.

**C2-X-051** If the engine cannot prepare a claim's canonical source record because the writer reports a loss (C2-W-134) or refuses a repair (C2-W-133), the engine retains the core node and reports `extension-transform-failed` naming the extension. Parsing and rendering continue with that core node.

**C2-X-035** With no matching renderer, the HTML renderer writes the fallback and reports `extension-fallback-rendered`. Where the HTML renderer writes the fallback of an extension node that carries attributes (an `id`, a class or a pair, C2-A-032), a `lang` or a `dir`, here, after a renderer fails (C2-X-050) or where a working standard renderer chooses the fallback itself, it writes the fallback inside a `<div>` for a block extension and a `<span>` for an inline extension, and that element carries them by the rules of every element (C2-H-009 to C2-H-014). An empty `lang` counts, and so does an attribute that the renderer drops (C2-H-017, C2-H-116, C2-H-128): where it drops every one, the element is written with no authored attribute, as `<div>` or `<span>`. A node with none of these adds no element. A standard renderer chooses the fallback for a value that is no color (C2-X-074), for a `carve.wiki` node it makes no link for (C2-X-057), for a `carve.cite` node with a key that has no entry (C2-X-058) and for a `carve.listTable` node of a supplied tree whose rows it cannot lay out (C2-X-078). The element then gets no class of the renderer, and the choice adds no report. A node that stands for a captioned code block adds none either (C2-X-082).

**C2-X-082** A block extension node *stands for a captioned code block* where its fallback is that one code block with its caption (C2-A-082) and its `source` record has the form `fence`, or it has neither a `source` record nor children nor slots. Resolution visits that caption in either view of C2-X-032, with the extension node as the block that carries it. So the caption takes its number (C2-H-149), a cross-reference to the id of the node resolves (C2-H-095), and in a figure group the node is a panel (C2-A-084). The HTML renderer writes the `<figure>` and the `<figcaption>` of C2-H-062 to C2-H-065, with the output of the registered renderer in place of the `<pre>`. The figure takes the attributes of the node. The line options of C2-H-063 and the keys `alt` and `inline`, which an image fence reads (C2-X-059, C2-X-090), stay on the node that the renderer receives, a copy without the caption in its fallback. The host tells the renderer that it writes the figure, and a renderer with a figure of its own then leaves it out. Where no renderer matches or the renderer fails, the node is written as that code block with the attributes of the node, so C2-X-035 adds no `<div>`; the report stays. The Carve writer writes the caption line below the source form of C2-X-027.

**C2-X-036** Every profile restriction and URL policy check applies inside slots and fallback. The render reports what they change in the copy it writes: the `children` and slots that a matching renderer writes, and otherwise the fallback, also after a renderer failure (C2-X-050). The other copy gives no entry and counts for neither `maxLosses` nor `strictLosses`. The caption of a claimed code block, which the host writes from the fallback in either case (C2-X-082), is part of the copy it writes. An extension node that the profile refuses is reported once, at the node (C2-H-165).

**C2-X-037** Equality compares an extension node's name, version, props, children, slots, fallback, payload, resource ids and source record under C2-A-161.

**C2-X-038** A reader validates extension props and slot content kinds against its registered extension schema when it knows the extension. It validates slot names against the tree declaration even without a registry.

**C2-X-052** In `interactive` mode a registered interactive renderer handles the node. In `static` mode an explicitly registered build-time renderer handles it; registration for interactive mode alone does not select that channel. A build-time renderer returns structured output (C2-X-034) that is self-contained and receives the same render host as C2-X-033. With no renderer in the selected channel, C2-X-035 writes the fallback. Both channels obey C2-X-034 and C2-X-036.

**C2-X-053** A host may register ordered document transforms. After includes and ordinary resolution, before HTML rendering, each receives a copy of the resolved render view and returns a view; registration order is execution order, and a later transform sees the earlier result. A transform may inspect the whole document, replace or insert nodes declared by its extension, claim existing directive nodes, and edit core nodes of the view: change their attributes or content, or replace them with core nodes, as a transform that numbers headings or turns inline footnotes into text does. It does not change the authored tree, source record or the tree the Carve writer reads. Snippets are expanded once, before the first transform, and a transform's snippet nodes are not expanded (C2-N-095).

**C2-X-054** A document transform keeps core nodes it does not replace in their order and may claim a directive only once. The first registered transform to claim a directive owns it; a later claim fails that transform. Inserted extension nodes require their ordinary declaration, valid slots and core fallback. The normal tree limits and profile restrictions apply to the resulting view, and every URL it writes passes C2-H-159 to C2-H-161.

**C2-X-055** The host checks ids in the transformed view in document order after each transform. An inserted or replacement node with an authored id already used by a preceding node fails that transform; the first node keeps its id. A duplicate authored id that the view held before the transform ran, which C2-A-039 reports, fails no transform: only the nodes a transform inserted, replaced or edited are checked. Generated ids, including heading and extension control ids, are allocated again over the final view by their ordinary rules, avoiding every authored id and earlier generated id. References in that view resolve against the final ids before HTML is written. A failed document transform leaves its input view intact and reports a diagnostic naming the extension, as in C2-X-050. The checks of C2-X-054 and of this clause are observable only in their result: a view that fails one fails that transform as this clause says, and a view that passes all of them is rendered. An engine may check only the nodes a transform inserted, replaced or edited, since every node it kept passed the same checks before it ran; the result is the one a check of the whole view gives. A render with document transforms therefore resolves twice: once before the first transform, and once over the final view for the generated ids and references of this clause.

**C2-X-079** An extension *generates ids* when its renderer or transform writes an id or an anchor name that the tree does not carry, as the tab controls of C2-X-048 do. A row of `data/extensions.json` marked `ids` generates ids: `carve.cite`, `carve.codeGroup`, `carve.glossary`, `carve.index`, `carve.indexTerm` and `carve.tabs`. In a render the host reads the `id` of every element of a renderer's structured output and the `name` of every `a` element in it (C2-X-085): it maps them under `idPrefix` (C2-H-223) and omits them in an old-only region of a diff (C2-H-222), as it does for the ids the core writes; only a `raw` node (C2-X-086) keeps ids the host does not read. Lint runs no renderer, since `renderers` is a render option, so an extension that is no row of that file counts there as one that generates ids. While an extension that generates ids is registered, `broken-fragment-link` reports nothing (C2-W-150).

## Standard extension: tabs

The standard extensions are a catalog that follows the core: this section is not part of the freeze candidate, and the clauses of the sections before and after it are, with the provisional status of the head of this document.

**C2-X-039** The core provides optional `carve.tabs` and `carve.tab` extensions at version `1`. The `tabs` div matcher produces `carve.tabs`; the nested `tab` div produces `carve.tab` only inside its `tabs` slot. A `tab` div elsewhere stays a core div.

**C2-X-040** The `tabs` matcher claims a div only when its body has one or more `tab` divs and no other blocks, and each `tab` div has a nonempty quoted title.

**C2-X-041** `carve.tabs` has one slot, `tabs`, whose ordered items are `block_extension` nodes named `carve.tab` and nothing else. Each `carve.tab` has an optional `title` slot of inline nodes and a `body` slot of blocks. The transform puts the quoted title in `title` as inline content and the div body in `body`. Their declarations list `slots` as [`tabs`] and [`title`, `body`], respectively.

**C2-X-042** The transform gives each `carve.tab` a core fallback with its title as a `strong` paragraph, when present, followed by its body blocks. The `carve.tabs` fallback concatenates those sequences in tab order.

**C2-X-043** The tabs renderer writes one radio input, one linked label and one panel per item of `tabs` in order, with the input of the selected tab (C2-X-056) checked. That is its output in its default host option `mode`, `css` (C2-X-056). In `aria` mode it writes the WAI-ARIA tab pattern inside the same wrapper `div` instead: per item in order one `button` element with, in this order, `type="button"`, `role="tab"`, its `id`, `aria-selected` (`true` for the selected tab and `false` for the others) and `aria-controls` with the id of its panel, plus `tabindex="-1"` on every button but the selected tab's, holding the content the label would hold; then per item in order one panel, a `div` with, in this order, `class="tab-panel"`, `role="tabpanel"`, its `id` and `aria-labelledby` with the id of its button, plus `hidden` on every panel but the selected tab's. The renderer writes no script in either mode; a host that selects `aria` ships the script that switches the panels. Its build-time renderer, which a host registers for static mode (C2-X-052), writes no input, no `label` element, no generated id and no script: inside the same wrapper `div` it writes, per item in order, a `<section class="tabs-panel">` holding an `<h3 class="tabs-label">` with the content the label would hold, followed by the panel content. The selection does not change static output. Nor does the host option `mode`: the build-time renderer writes no button either. No output of the renderer has a line break between the elements it writes.

**C2-X-044** The tabs renderer renders each label from the tab's `title` slot and each panel from its `body` slot. It escapes text and attributes through the host renderer. The language and the direction of a tab stand on its panel and on its label, after `for`, or on its button in `aria` mode, after `aria-controls`.

**C2-X-045** The tabs transform keeps the nested `tab` divs as div source in the outer `source.body`, in the canonical spelling of C2-X-026. A Pandoc bridge carries this structure as nested Divs with the classes `tabs` and `tab`.

**C2-X-046** A reader that knows `carve.tabs` (C2-X-038) refuses a `carve.tab` outside `carve.tabs.slots.tabs`, an item of that slot that is not `carve.tab`, or a tab without its `body` slot. The path of the refusal is the node it names: the `carve.tab`, the item of the slot, or the tab.

**C2-X-047** The tabs renderer groups the controls under the `tabsGroup` label (C2-H-125) and names each panel with the plain text of its title, or, when the title is absent, `Tab`, one space and its position counted from 1, as `Tab 1`. The wrapper is `<div class="tabs">` with `role="group"` and an `aria-label` with that group label before authored attributes are applied. It writes the authored id, `tabs` followed by the authored classes, and the other authored attributes in the order of C2-H-009. In `aria` mode the wrapper takes `role="tablist"` instead, and a panel takes its name from its button through `aria-labelledby` and carries no `aria-label`; a button without a title holds the `Tab 1` text. An authored `role` of the `carve.tabs` node takes the place of the generated role, and an authored `aria-label` or `aria-labelledby` the place of the generated name, in every mode: the wrapper writes the authored ones of these three attributes after its class, in their authored order, then the generated role and name that no authored attribute replaced. The panel of a tab writes the authored attributes of the `carve.tab` node by the same rules, except the key `selected` (C2-X-056): the authored id, `tab-panel` followed by the authored classes, and the other authored attributes in the order of C2-H-009, with an authored `role`, `aria-label` or `aria-labelledby` in place of the generated role or name. In static mode the `section` writes them, with `tabs-panel` as the generated class. In `aria` mode the panel writes its generated attributes in the order of C2-X-043, the authored classes after `tab-panel`, and then the language, the direction and the other authored attributes before `hidden`. There the authored id takes the place of the generated panel id, on the panel and in the `aria-controls` of its button, unless it is empty or holds ASCII white space; an authored `role` takes the place of `role="tabpanel"`, an authored `aria-label` or `aria-labelledby` the place of the generated `aria-labelledby`, and an authored `hidden` the place of the generated one. The element of a `carve.tab` node takes no generated `data-source-line` (C2-H-016). Without a stylesheet every panel of the `css` mode stays visible.

**C2-X-048** The tabs renderer gives each radio input a unique document-scoped id and links its label to that id. With `idPrefix` (C2-H-223), the host prefixes each emitted input, button and panel id, each `for`, `aria-controls` and `aria-labelledby` reference, and the radio group `name` (C2-X-085); the allocation and collision tests below use the unprefixed ids. The groups are counted in document order from 1: group N has the input name `tabs-N`, and its inputs the ids `tabs-N-0`, `tabs-N-1` and so on, counted from 0. In `aria` mode each button takes the id its input would take, and the panel of button `tabs-N-K` the id `tabs-N-K-panel`. Where any authored id or any generated heading id is one of the ids of a group, that group takes the next N whose ids no authored id or generated heading id takes, and later groups count on from it. The ids of a group are the ids it writes in its mode. For a panel that takes an authored id (C2-X-047), the generated id it replaces counts as the id of the group, and the authored one does not. A code group uses a separate counter from 1: its Kth tab, counted from 1, has the id `codegroup-N-tab-K`. The collision rule above applies separately to the ids of each tabs or code-group scheme.

**C2-X-056** A tab's nonempty quoted title is its only label source (C2-X-040); a bracket label, a `label` attribute or a first heading does not supply a tab title. A tab whose attributes hold the key `selected`, with any value, is marked. The first marked tab is the selected tab, and with no mark the first tab is, so exactly one tab is selected; a later mark is ignored without a diagnostic. The key compares as an attribute name does (C2-H-013). The standard tabs renderer takes the host option `mode`, `css` or `aria`, with `css` the default, as the code-group extension does; creating the renderer with another value fails. The option is a setting of the renderer, not the render option `mode` of C2-H-122, and it changes only the interactive output (C2-X-043). The group label of C2-X-047 applies in every mode, and the panel names in `css` mode only: in `aria` mode the button names its panel, and in static mode the heading of each section names it. A per-instance host class does not change the standard tabs contract.

Input:

```carve
:::: tabs
::: tab "Install"
Run setup.
:::

::: tab "Use"
Open the app.
:::
::::
```

Tree:

```json
{
  "type": "document",
  "astVersion": "3.0",
  "extensions": [
    { "name": "carve.tab", "version": "1", "required": false, "slots": ["title", "body"] },
    { "name": "carve.tabs", "version": "1", "required": false, "slots": ["tabs"] }
  ],
  "children": [{
    "type": "block_extension",
    "name": "carve.tabs",
    "version": "1",
    "children": [],
    "slots": { "tabs": [
      {
        "type": "block_extension",
        "name": "carve.tab",
        "version": "1",
        "children": [],
        "slots": {
          "title": [{ "type": "text", "value": "Install" }],
          "body": [{ "type": "paragraph", "children": [{ "type": "text", "value": "Run setup." }] }]
        },
        "fallback": [
          { "type": "paragraph", "children": [{ "type": "strong", "children": [{ "type": "text", "value": "Install" }] }] },
          { "type": "paragraph", "children": [{ "type": "text", "value": "Run setup." }] }
        ],
        "source": { "form": "div", "name": "tab", "title": "Install", "body": "Run setup.\n" }
      },
      {
        "type": "block_extension",
        "name": "carve.tab",
        "version": "1",
        "children": [],
        "slots": {
          "title": [{ "type": "text", "value": "Use" }],
          "body": [{ "type": "paragraph", "children": [{ "type": "text", "value": "Open the app." }] }]
        },
        "fallback": [
          { "type": "paragraph", "children": [{ "type": "strong", "children": [{ "type": "text", "value": "Use" }] }] },
          { "type": "paragraph", "children": [{ "type": "text", "value": "Open the app." }] }
        ],
        "source": { "form": "div", "name": "tab", "title": "Use", "body": "Open the app.\n" }
      }
    ] },
    "fallback": [
      { "type": "paragraph", "children": [{ "type": "strong", "children": [{ "type": "text", "value": "Install" }] }] },
      { "type": "paragraph", "children": [{ "type": "text", "value": "Run setup." }] },
      { "type": "paragraph", "children": [{ "type": "strong", "children": [{ "type": "text", "value": "Use" }] }] },
      { "type": "paragraph", "children": [{ "type": "text", "value": "Open the app." }] }
    ],
    "source": { "form": "div", "name": "tabs", "body": "::: tab \"Install\"\nRun setup.\n:::\n\n::: tab \"Use\"\nOpen the app.\n:::\n" }
  }]
}
```

HTML with the tabs renderer:

```html
<div class="tabs" role="group" aria-label="Tabs"><input type="radio" name="tabs-1" id="tabs-1-0" checked><label for="tabs-1-0">Install</label><input type="radio" name="tabs-1" id="tabs-1-1"><label for="tabs-1-1">Use</label><div class="tab-panel" role="group" aria-label="Install"><p>Run setup.</p></div><div class="tab-panel" role="group" aria-label="Use"><p>Open the app.</p></div></div>
```

HTML with the tabs renderer in `aria` mode:

```html
<div class="tabs" role="tablist" aria-label="Tabs"><button type="button" role="tab" id="tabs-1-0" aria-selected="true" aria-controls="tabs-1-0-panel">Install</button><button type="button" role="tab" id="tabs-1-1" aria-selected="false" aria-controls="tabs-1-1-panel" tabindex="-1">Use</button><div class="tab-panel" role="tabpanel" id="tabs-1-0-panel" aria-labelledby="tabs-1-0"><p>Run setup.</p></div><div class="tab-panel" role="tabpanel" id="tabs-1-1-panel" aria-labelledby="tabs-1-1" hidden><p>Open the app.</p></div></div>
```

HTML with the build-time tabs renderer, `--mode static`:

```html
<div class="tabs" role="group" aria-label="Tabs"><section class="tabs-panel"><h3 class="tabs-label">Install</h3><p>Run setup.</p></section><section class="tabs-panel"><h3 class="tabs-label">Use</h3><p>Open the app.</p></section></div>
```

HTML without the tabs renderer:

```html
<p><strong>Install</strong></p>
<p>Run setup.</p>
<p><strong>Use</strong></p>
<p>Open the app.</p>
```

Written Carve source:

```carve
:::: tabs
::: tab "Install"
Run setup.
:::

::: tab "Use"
Open the app.
:::
::::
```

## Standard extension source forms

**C2-X-057** A registered `wiki` inline matcher claims `:wiki[Page]` as an inline extension with the parsed content as its target and core-text fallback. In `:wiki[Page|Display]` the content before the first `|` is the target and the content after it the display text, which is the fallback: `:wiki[Main Page|home]` falls back to `home`. Without a `|` the content is both. The fallback is always one `text` node whose value is the display text, also where that text is empty: `:wiki[]` and `:wiki[Page|]` both have the fallback `[{"type": "text", "value": ""}]`. Its renderer may turn that target into a link only through the host URL helper and C2-H-159. A heading reference uses the existing core `</#id>` or `[Label](#id)` forms, and a bare URL or email uses an angle autolink; none gets a new delimiter from an extension (C2-X-013).

**C2-X-058** A registered `cite` inline matcher claims `:cite[key]` as an inline extension with the key as its core-text fallback. A locator is an attribute, for example `:cite[doe]{locator="p. 4"}`, not punctuation inside the key. `:cite[a; b]` names several keys in one citation, separated by `;` and the spaces around it, and each key is resolved on its own. A named `bibliography` or `references` directive may hold definitions as core definition-list entries, with each term the citation key and its description the definition. A document transform may claim that directive and resolve the citations from it (C2-X-053); the claimed directive renders every entry in source order, including entries no citation uses. A cited key that only data the host gives the extension defines is listed in the last claimed directive, after that directive's own entries: the entries of all directives are numbered in source order and such keys after them in the order they are first cited. Without that extension, the inline form and directive retain their core fallback.

**C2-X-059** The standard `imgFence` matchers claim code fences whose language is `img` or `image` and whose body is SVG source, producing `carve.imgFence.img` or `carve.imgFence.image`, respectively. Its fallback is that core code block without its attributes (C2-X-024). Its trusted sanitizer removes unsafe elements with their descendants and unsafe attributes, then accepts only a single well-formed SVG root it can reduce to a bounded image without scripts, event attributes, active or external references, or foreign content. The accepted root supplies the SVG default namespace to its descendants unless an `xmlns` declaration changes it. A child whose namespace after the `xmlns` declarations in scope is not the SVG namespace is foreign content and is removed with its descendants: a child with `xmlns="urn:x"` or `xmlns=""` is removed, while one with `xmlns="http://www.w3.org/2000/svg"` stays. If it cannot, the renderer writes the fallback and reports its failure under C2-X-050. Every childless element of the sanitized SVG tree serializes self-closing, including an element emptied by sanitization. A namespace declaration `xmlns:xlink` is not written when its value, with character references read, is empty or holds a space, tab, line feed, carriage return or U+00A0 anywhere; a child `xmlns` is not written when its value holds any of those whitespace characters: such a value is no URI reference, so `xmlns:xlink=" urn:x"` and `xmlns:xlink="&#160;"` write nothing, while `xmlns:xlink="urn:x"` stays. Other namespace values on surviving elements are unchanged, including non-ASCII and relative values. It writes the standard SVG namespace on the root and percent-encodes the accepted SVG as UTF-8 in a `data:image/svg+xml` URL for the `src` of one `<img>`; the encoded URL may be no longer than the existing 8 MiB extension payload bound (C2-X-030). The fence’s authored `alt` attribute supplies the image’s alt text; without it, the image writes `alt=""`, even when the SVG has a `<title>`. The other authored attributes are written on the `<img>` under C2-H-009 to C2-H-014. For a captioned fence they are written on its `<figure>` (C2-X-082). The library options of C2-X-090 may change this output.

**C2-X-060** Only the `imgFence` sanitizer's own result, passed directly to that `<img>` sink with its provenance intact, receives the URL-policy exception of C2-H-159. A source URL, an authored `data:` attribute, a copied sanitizer string or a value passed to another sink has no exception. The host applies the profile and its other attribute filters to the image and does not pass an unsafe sanitizer result through as HTML.

**C2-X-090** An engine may offer the library option `allowInline`, `false` by default, on the `imgFence` renderer; no command line flag sets it. With it, a fence whose attributes hold the key `inline` writes the sanitized `<svg>` element itself, through a `raw` node (C2-X-086), in place of the `<img>`. Without the option, or without the key, the output is the `<img>` of C2-X-059. The authored attributes other than `inline`, `alt`, `src`, `srcset` and `sandbox` replace those of the same name on the root and pass the sanitizer. A non-empty `alt` writes `role="img"` and an `aria-label` with its text on the root in place of the root's own `role`, `aria-label`, `aria-labelledby` and `aria-hidden`; an attribute of one of these names on the fence is written, and an authored `role` or non-empty `aria-label` wins over the one from `alt`. With an `alt`, the label is written as text after sanitizing, so the URL tests of the sanitizer do not apply to it. The ids inside the SVG are written as they are, without `idPrefix`. The page's styles apply to the element, and its ids share the page's namespace, so a host turns the option on for trusted documents only. An engine may also offer the library options `allowStyle`, `allowLinks`, `allowAnimation` and `allowExternalImages` on the renderer, each `false` by default and set by no command line flag. They keep, in this order, the `style` attribute without its dangerous values, `<a>` elements and external links, animation elements, and `<image>` elements with their external references. A URL of a dangerous scheme is removed under every option. With all of them off, the sanitizer is the one of C2-X-059.

No conformance case covers C2-X-090: neither the case options nor the command line carries a library option of a renderer.

## Standard extensions of the 0.1 catalog

These extensions follow the catalog status of the tabs section. Each with a matcher claims a core node by the matcher its row of `data/extensions.json` names, and with no renderer in the selected channel C2-X-035 writes its fallback. A row marked `transform` is a document extension (C2-X-072).

**C2-X-061** A diagram extension of the fenced renderers, as `carve.fencedRender.mermaid`, and `carve.mathBlock` claim a code block by its language (C2-X-010), and their fallback is that core code block without its attributes (C2-X-024). A diagram extension has a build-time renderer (C2-X-052) only where the host gives it a build function, and the engine makes no network call. In `static` mode without one, C2-X-035 writes the fallback, the plain code block `<pre><code class="language-mermaid">`, and no `<pre class="mermaid">` source element as in 0.1.

**C2-X-062** The renderer of `carve.mathBlock` writes `role="math"` on the element that holds the math, as core display math does (C2-H-072, C2-H-077).

**C2-X-063** The `code-group` div matcher of `carve.codeGroup` claims a div only when its body holds one or more code blocks and no other blocks; a body with another block stays a core div, as a `tabs` body does (C2-X-040), so no block is lost. The label of a panel is the bracket label of its code block, or, where it has none, its quoted title, or else its language.

**C2-X-064** The spoiler is one extension with two node names, because a definition has one matcher form: `carve.spoiler`, which the `spoiler` inline matcher makes of `:spoiler[...]`, and `carve.spoilerBlock`, which the `spoiler` div matcher makes of `::: spoiler`. A host registers both together. The `carve.spoiler` node holds the bracket content in `children`, which its renderer writes, and a copy of it in its fallback, so resolution visits the content on every path (C2-X-032, C2-A-122).

**C2-X-065** `carve.details`, which the `details` div matcher makes, and `carve.spoilerBlock` take the fallback of a tab (C2-X-042): the quoted title as a `strong` paragraph, when present, followed by the body blocks. The core div with its class is not their fallback.

**C2-X-066** A span key an extension adds for rendering and lint, as `samp`, `var`, `cite`, `dfn` and `q` from `carve.semanticSpan`, is an ordinary attribute for C2-A-035: only `abbr`, `time` and `kbd` are semantic keys of the core, so an added key merges with its other spellings by the general rule, and the duplicate checks treat it as any other key. With that extension registered, `[text]{q}` writes `<q>text</q>`. A `cite` key with a nonempty value beside `q` supplies the quote's `cite` attribute instead of a `<cite>` element: `[text]{q cite="https://example.org/a"}` writes `<q cite="https://example.org/a">text</q>`. A bare or empty `cite` beside `q` still makes a `<cite>` element inside the quote, so `[text]{q cite}` writes `<q><cite>text</cite></q>`. Without `q`, `cite` retains its existing element meaning even when it has a value. When other semantic keys occur beside `q`, `q` is outermost and the remaining keys keep their existing nesting order inside it. The `q` key matches in lower case only, as the other semantic keys do. The extension claims no source form: `:abbr[x]`, `:time[x]`, `:kbd[x]`, `:samp[x]`, `:var[x]` and `:dfn[x]` stay unqualified inline extensions (C2-A-124) with or without it, so `:samp[x]` writes `<span class="ext-samp">x</span>`. The 0.1 extension also read that form; `deprecated-semantic-name-form` reports it (C2-W-110).

**C2-X-067** The `glossary` transform writes its definition lists inside the core `<div class="glossary">` wrapper of the directive, which carries the directive's attributes; it does not put those attributes on a list.

**C2-X-068** In `author-date` mode the author and year of a reference entry come from a span around its key in the description term, `:: [doe]{author="Doe" year="2020"}`, since a term takes no attributes in source, or from data the host gives the extension. The standard cite renderer takes the host option `mode`, `numbered` or `author-date`, with `numbered` the default; creating the renderer with another value fails.

**C2-X-069** A document transform does not see the render option `labels`, so the `index` extension takes the label of its back-links as its own option `backrefLabel`; its default is the default of the label `indexBackref`, `Back to`.

**C2-X-070** In the `number-title` style, `carve.headingNumbers` replaces a heading cross-reference with a link that holds the number and a copy of the target's title. A heading cross-reference inside that copy is not expanded again: it stays a reference and renders as a plain link with its target's title, so copies do not nest and a title that refers to itself ends. With `{#a}` on `= A </#b>`, `{#b}` on `== B </#c>` and `{#c}` on `== C`, the reference in `A` writes `Section 1.1 - B C`, not `Section 1.1 - B Section 1.2 - C`.

**C2-X-077** `carve.headingNumbers`, `carve.toc` and `carve.tocPlacement` count the headings that are children of the document, the ones C2-H-026 wraps in a section, whether `sections` is on or off. The children of an include node at document level count too, at every depth of nested includes, with the levels its `shift` gives them (C2-N-048). A heading inside a block quote, a div, a list or a footnote takes no number and no entry, nor does one that an include inside such a container brings in, and `carve.headingNumbers` also numbers no heading with the class `unnumbered` or a level below its option `minLevel`. A heading cross-reference whose target has no number is not rewritten: it renders as the core writes it (C2-H-096).

**C2-X-071** The diagram presets are fenced renderers as `carve.fencedRender.mermaid` is, with one row per fence language: `abc`, `chart`, `d2`, `dot`, `graphviz`, `plantuml`, `puml`, `vega-lite` and `wavedrom`. The renderer writes the code text, without its last line break, in a `<pre>` whose class is `graphviz` for `dot` and `graphviz`, `plantuml` for `plantuml` and `puml`, and the language otherwise, with `role="img"` and an `aria-label` of that class, escaping `&` and `<`: `<pre class="d2" role="img" aria-label="d2">a -> b</pre>`. `chart` and `vega-lite` write a `<div>` with that class, role and label around `<script type="application/json">`, which holds the text with each `</` written as `<\/`. An authored `role`, `aria-label` or `aria-labelledby` replaces the generated one. The renderer, and `carve.fencedRender.mermaid` with it, writes the quoted title of the code block as the `title` attribute of that `<pre>` or `<div>`, as a code block does (C2-H-048): it is the first key in the order of C2-H-009, and an authored `title` key wins over it. A fence opened with `` ```mermaid "Arch" `` writes `<pre class="mermaid" title="Arch" role="img" aria-label="mermaid">`.

**C2-X-072** A row of `data/extensions.json` marked `transform` has no matcher: its extension is a document transform (C2-X-053), or it sets what the core renderer writes, as `carve.semanticSpan` (C2-X-066) and `carve.smartQuotes` (C2-X-075) do. `--extensions` registers such a row as it registers any other, with its standard renderer on `render` and the default of each host option it takes (C2-T-010). The rows are `carve.autolink`, `carve.codeCallouts`, `carve.externalLinks`, `carve.glossary`, `carve.headingNumbers`, `carve.headingPermalinks`, `carve.headingReference`, `carve.index`, `carve.semanticSpan`, `carve.smartQuotes`, `carve.tabNormalize`, `carve.tableChart`, `carve.toc` and `carve.tocPlacement`. Registering `carve.glossary` registers `carve.term` with it, and `carve.index` registers `carve.indexTerm`; the transforms of `carve.glossary`, `carve.index` and `carve.tocPlacement` claim the directive of that name, and the transform of `carve.toc` inserts its table before the first block. `carve.codeCallouts` makes the nodes `carve.codeCallouts.code` and `carve.codeCallouts.list`, which have no row of their own.

**C2-X-073** `carve.autolink` turns a bare `http`, `https` or `mailto` URL or email address in text into a core autolink, outside links, autolinks, images, references, code, math, raw and literal spans. `carve.externalLinks` writes `rel="noopener noreferrer"` and `target="_blank"` on a link or autolink whose URL has the scheme `http` or `https`. `carve.headingPermalinks` writes, after the content of each heading with an id, one space and `<a href="#id" class="permalink" aria-label="Permalink">¶</a>`. `carve.headingReference` adds the class `heading-ref` to a link that a heading resolves (C2-H-083). `carve.tabNormalize` replaces each tab in the value of a code block or a code span with two spaces; its library call takes `width`, a count of spaces, 2 by default. `carve.codeCallouts` claims a code block whose lines end in `<n>` together with the paragraph of `<n> text` lines directly below it: the code writes each mark as `<b class="callout" data-callout="n">n</b>`, and the paragraph becomes `<ol class="callouts">` with one `<li value="n">` per line.

**C2-X-074** The `color` inline matcher of `carve.colorSwatch` claims `:color[value]`, with the value in its `value` slot. A hex color, an `rgb()`, `rgba()`, `hsl()` or `hsla()` color or a CSS color name renders as `<span class="swatch"><span class="swatch-chip" style="background-color:V"></span> V</span>`, with V the value; any other value writes the fallback. A hex color is `#` followed by three, four, six or eight ASCII hexadecimal digits in either case, as in CSS: the fourth digit of the short form and the last two digits of the long form are the alpha channel. So `#F008` and `#ff000080` are colors, and `#ff00f` writes the fallback.

**C2-X-091** `carve.tableChart` draws a chart from a pipe table. Its document transform (C2-X-053) replaces each table that has the attribute `chart`, its name compared without ASCII case, by a block extension `carve.tableChart` without attributes, whose slot `table` holds the table and whose fallback is a core copy of it. It leaves out a table inside a snippet definition, a table inside another table that it replaces, and a table that is a direct child of a figure group, whose letter belongs to the table. The last two are written as without the extension, with no report.

The renderer reads the first cell of each body row, other than a header row, as a label and each further column as one data series, named by its header cell. It ignores the rows of the table foot. It writes the table alone, as the core writes it, and reports `extension-fallback-rendered` with the reason, unless all of these hold for the table it receives:

- the value of `chart` is `bar`, `line` or `pie`;
- no cell is merged;
- it has one header row, where a row of header cells alone in a body counts too, at least one data column, exactly one for `pie`, and at least one other body row;
- each body row has as many cells as the header row;
- each label and each series name has text (C2-H-143) other than white space;
- each data cell holds text alone, and that text is a number: an optional `-`, then `0` or digits that do not begin with `0`, then optionally `.` and digits. Text that a snippet use placed counts as text.

The report is one render loss for the table, in the order of the other losses of the render. It stands at the first cell or row that breaks a condition, else at the table.

Otherwise the renderer writes a `<figure>` with the class `chart-figure` and the `id`, `lang` and `dir` of the table. It holds, in this order: where the table has a caption, the `<figcaption>` with the caption and its number; the marker, `<div class="chart" role="img">` with the plain text of the caption, or `chart` without one, as its `aria-label`; and the table without its caption and those three attributes. The marker holds a `<script type="application/json">` as that of `carve.fencedRender.chart` does (C2-X-071), with `<!--` written as `<\u0021--` too. Its text is this JSON, without white space and with the keys in this order:

```json
{"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"label":"North","data":[120,135]}]}}
```

The labels and names are plain text (C2-H-143), with the source spelling of smart punctuation while `smartTypography` is off, and without the characters that C2-H-172 removes. Their JSON strings escape `"`, `\` and U+0000 to U+001F, as `\b`, `\t`, `\n`, `\f` and `\r` or else as `\u` and four lowercase hexadecimal digits, and no other character. A number is written with the digits of the cell.

The extension has a build-time renderer (C2-X-052) only where the host gives it a build function. That function receives the JSON as it is before `</` and `<!--` are replaced, and its output stands in the marker in place of the `<script>`. Two host options concern the table: `table`, `visible` by default, where `details` puts it in a `<details>` that static mode writes with `open`; and `summary`, the text of its `<summary>`, `Data table` by default. No command line flag sets an option of the extension.

**C2-X-075** The default quote glyphs of each locale are the rows of `data/typography-locales.json`. `carve.smartQuotes` gives smart typography the quote glyphs of the host option `locale`, a string with `en` the default, so that `de` writes `„a“`. A locale gives the glyphs of the four quote kinds; the apostrophe (C2-I-105) is `’` in every locale, so that `de` writes `It’s ‚x‘`. It changes nothing while `smartTypography` is off. The values of its row are the locales with glyphs of their own, and any other string is taken too: ignoring ASCII case and reading `_` as `-`, a locale takes the glyphs of its value, else of its language, the part before the first `-`, else of `en`. So `DE_at` writes `„a“` and `xx` writes `“a”`. Its library call also takes `openDoubleQuote`, `closeDoubleQuote`, `openSingleQuote` and `closeSingleQuote`, each a string that replaces that glyph of the locale; `closeSingleQuote` replaces the glyph of the apostrophe too. `width` and the four glyphs are no renderer options of the rows, so `--extension-options` refuses them (C2-T-010).

**C2-X-076** `carve.listTable` reads an item of a row as a span mark only when the item holds exactly one paragraph whose only inline is a text node with the value `<` or `^`. A literal-text span is never a mark: an item `` !`<` `` is a cell that holds `<` (C2-I-018). A `<` joins its cell to the cell on its left and a `^` to the cell above, within one group of rows: the rows that `header-rows` counts, one body, or the rows that `footer-rows` counts. A `<` in the first column, a `<` whose left cell a row span covers from above, a `^` in the first row of its group and a `^` below a cell that spans more than one column join nothing, and the item is an ordinary cell that holds the mark as text.

**C2-X-078** The transform of `carve.listTable` claims a div named `list-table` only when its body is one list, bullet or ordered, each item of which holds one list and nothing else; another such div stays a core div. Each item of the outer list is a row, and each item of its list is a cell. The standard renderer writes the rows as a table laid out by C2-H-055. `<table>` carries the div's `id`, its classes but `list-table`, and its pairs but `header-rows`, `header-cols` and `footer-rows`; the div's title is a `<caption>` that holds its inlines. Those three keys take a decimal integer above 0, and another value has no effect. `aligns`, `valigns` and `widths` set the columns as on a pipe table (C2-B-211, C2-B-212): the whole value is checked before any entry is applied and entries are compared as written, so `right,x` and `Right` set no column. A value that is not valid has no effect (C2-B-227), and none of the three is written on `<table>`, valid or not (C2-H-153). The table has as many columns as its widest row, counting the spans of C2-X-076, and each slot a shorter row lacks is an empty `<td></td>` at its end. `header-rows` N puts the first N rows in `<thead>` and `footer-rows` M the last M of the rows below them in `<tfoot>`, each taking at most the rows there are (C2-B-187); the rest is one `<tbody>`. A cell of a head row is `<th scope="col">`. Below the head, a cell in one of the first `header-cols` columns, and a cell whose item has the key `header`, with any value, is `<th scope="row">`; every other cell is `<td>`. A cell carries the `id`, classes and pairs of its item, but `header`, `scope`, `rowspan` and `colspan`, which are not written, and `align` and `valign`, which write the `style` of C2-H-057 with their values. A cell's `align` and `valign` are read as C2-H-015 reads an authored `align`: ASCII whitespace at the ends of the value is removed and its ASCII letters are folded to lower case. A valid `align` is `left`, `right` or `center`, and a valid `valign` is `top`, `middle`, `bottom` or `baseline` (C2-A-092); a valid value, folded, is the cell's own mark for that axis (C2-B-213). Another value has no effect and is not written, and the cell takes that axis from its column's `aligns` or `valigns` entry, where there is one. A cell whose item holds one paragraph holds that paragraph's inlines; any other cell holds its blocks as they are written at the top level, one line feed apart.

**C2-X-081** The placements of `carve.tocPlacement` in one render share an output budget with the numbers of C2-H-201: 1,000,000 bytes, or 8 times the source length in UTF-8 bytes, whichever is more. It is not the derived-text budget, and for a supplied tree with more than one placement the source length is never more than the byte length of the tree as JSON. A placement is charged after the placements inside its body, and otherwise in document order. Its charge is the engine's upper estimate of the bytes it adds, at least the UTF-8 byte length of its entry list as the standard renderer writes it, indentation included; an engine may leave the list of a lone placement uncharged, since one list grows only with the source. A placement whose charge is more than what remains draws nothing and writes no list: the standard renderer still writes its authored body and its `<nav>` with its accessible name and title, so a bare one is `<nav class="toc" aria-label="Table of contents"></nav>`, and the fallback of C2-X-035 is written without the list. A later placement that fits what remains still draws on it. Nothing is reported, as in 0.1. Since the charge is an estimate, the placement at which the budget runs out may differ between engines and is outside byte conformance, as the refusals of C2-W-133 are; apart from the uncharged list of a lone placement, the entry lists of one render never come to more than the budget.

## Writing consistency

**C2-X-049** A writer with a source record that does not parse and transform back to an equal extension node writes the fallback and reports `structure-unspellable`. The test needs the extension's matcher, so it is the test of a writer that has the extension registered; a writer without it follows C2-X-023. A `write` call reads the option `extensions` for this test.

## Carrying Carve facts through a tree that has no slot for them

This section is non-normative. Bridges can use these marker attributes when another tree has no native slot for a Carve fact. The value forms below are a recommended convention. JSON means a JSON-encoded value; `true` means a presence marker. A bridge that drops a marker loses the listed fact and nothing else.

| Marker | Carve tree field | Value form |
| --- | --- | --- |
| `carve-columns` | `table.columns` | JSON array of column nodes |
| `carve-comment` | `comment.form`, `comment.value` | JSON object |
| `carve-critic-comment` | `critic_comment.value` | string |
| `carve-tree` | definition nodes in `document.children` | JSON array of nodes |
| `carve-frontmatter` | `frontmatter.format`, `frontmatter.value` | JSON object |
| `carve-title` | a container's `title` | JSON array of inline nodes |
| `carve-group-label` | `groupLabel` | string |
| `carve-generated-id` | `heading.generatedId` | string |
| `carve-literal` | `literal_inline.value` | string |
| `carve-span` | `table_cell.span` | string span mark |
| `carve-autolink` | `autolink` identity and fields | JSON autolink node |
| `carve-block-image` | `paragraph.role: "image"` | `true` |
| `carve-block-math` | `paragraph.role: "math"` | `true` |
| `carve-xref` | `xref` identity | `true` |
| `carve-key` | `xref.key` or a keyed reference's `key` | string |
| `carve-form` | `xref.display` or a reference's `refForm` | string |
| `carve-block-quote` | `block_quote.attrs` | JSON object |
| `carve-list` | `list.marker.char` | one character |
| `carve-admonition` | `admonition.kind` | string |
| `carve-directive` | `directive.kind` | string |
| `carve-figure-group` | `figure_group` identity | `true` |
| `carve-paragraph` | `paragraph.attrs`, `paragraph.role` | JSON object of present fields |
| `carve-footnote-ref` | `footnote_ref.key`, `footnote_ref.namespace` | JSON object |
| `carve-inline-attrs` | inline node `attrs` | JSON object |
| `carve-insert` | `insert` identity | `true` |
| `carve-delete` | `delete` identity | `true` |
| `carve-mention` | `mention.target`, `mention.kind`, `mention.label` | JSON object of present fields |
| `carve-tag` | `tag.name` | string |
| `carve-symbol` | `symbol.name` | string |
| `carve-abbreviation` | `abbreviation.key`, `abbreviation.namespace`, `abbreviation.expansion` | JSON object of present fields |
| `carve-smart` | `smart_punctuation.kind`, `smart_punctuation.source`, `smart_punctuation.glyph` | JSON object of present fields |
| `carve-task` | `list_item.task.mark` | one character |

A Pandoc `Example` list round trip can use `carve-example=1` and `carve-example-delimiter=TwoParens` as list attributes to retain its document-wide counter style.
A Pandoc bridge can carry a quoted span as matching opening and closing `smart_punctuation` nodes and pair them on export.

## Counts

| Section | Clauses |
| --- | ---: |
| Registration and matching | 15 |
| Transformation and carriage | 19 |
| Resolution, rendering and equality | 21 |
| Standard extension: tabs | 11 |
| Standard extension source forms | 5 |
| Standard extensions of the 0.1 catalog | 20 |
| Writing consistency | 1 |
| **Total** | **92** |
