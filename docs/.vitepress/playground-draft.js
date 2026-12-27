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
  let failed = false
  const leavesLink = (source) => linkSource !== null && source !== linkSource
  return {
    linkOpened(source) { linkSource = source; opened = true; failed = false },
    linkCopied(source) {
      // A link to an edited document is no longer the one that was opened.
      if (source !== linkSource) opened = false
      linkSource = source
      failed = false
    },
    /**
     * Whether to store without the save delay: the document moved on from its link, and a
     * reload would bring the link back. Full or blocked storage is not tried on every key.
     */
    savesNow(source) { return leavesLink(source) && !failed },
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
      catch { failed = true; return /* Storage blocked or full: the link stays the only copy. */ }
      if (!leavesLink(source)) return
      linkSource = null
      opened = false
      dropLink()
    },
    clear() {
      try { storage().removeItem(DRAFT_KEY) } catch { /* nothing stored */ }
    },
  }
}
