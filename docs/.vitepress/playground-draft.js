/**
 * The saved draft of the playground, next to a share link in the address bar.
 *
 * On a reload the link wins over the draft. So a link that was only opened must not
 * replace the draft, and a document that moved on from its link must drop the link.
 */
const DRAFT_KEY = 'carve-playground-draft'

/** `storage` is a function because reading `localStorage` throws where storage is blocked. */
export function createDraftStore({ storage, dropLink }) {
  // The source behind the link in the address bar, and whether it was opened rather than copied here.
  let linkSource = null
  let opened = false
  return {
    linkOpened(source) { linkSource = source; opened = true },
    linkCopied(source) { linkSource = source },
    /** The document moved on from its link: store it at once, because a reload would bring the link back. */
    leavesLink(source) { return linkSource !== null && source !== linkSource },
    read() {
      try {
        const draft = JSON.parse(storage().getItem(DRAFT_KEY) ?? 'null')
        if (!draft || typeof draft !== 'object' || typeof draft.source !== 'string') return null
        // The shared flag keeps raw HTML off after a reload for a document that came from a link.
        return { source: draft.source, shared: draft.shared !== false }
      } catch {
        return null
      }
    },
    write(source, shared) {
      if (opened && source === linkSource) return
      try { storage().setItem(DRAFT_KEY, JSON.stringify({ v: 1, source, shared })) }
      catch { return /* Storage blocked or full: the link stays the only copy. */ }
      if (!this.leavesLink(source)) return
      linkSource = null
      opened = false
      dropLink()
    },
    clear() {
      try { storage().removeItem(DRAFT_KEY) } catch { /* nothing stored */ }
    },
  }
}
