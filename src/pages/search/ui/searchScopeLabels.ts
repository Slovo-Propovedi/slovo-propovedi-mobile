export type SearchScope = 'listen' | 'read'

// One source for the scope names: the pill labels and the submitted field's
// « в Слушать/Читать» context must never drift apart.
export const SEARCH_SCOPE_LABELS: Record<SearchScope, string> = {
  listen: 'Слушать',
  read: 'Читать',
}
