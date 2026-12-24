import { getListRowContentInset } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'

export const SUGGESTION_ICON_SIZE = 20

// Where the value text starts: after the shared row content inset, the magnifier
// and its gap.
export const getSuggestionTextIndent = (rowGutter: number) =>
  getListRowContentInset(rowGutter) + SUGGESTION_ICON_SIZE + INDENTS.middle
