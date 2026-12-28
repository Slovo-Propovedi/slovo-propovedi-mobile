import { getListRowContentInset } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'

export const SUGGESTION_ICON_SIZE = 20
export const SUGGESTION_AVATAR_SIZE = 32

// Where the value text starts: after the shared row content inset, the leading
// slot (avatar for preacher hints, magnifier for books) and its gap.
export const getSuggestionTextIndent = (rowGutter: number) =>
  getListRowContentInset(rowGutter) + SUGGESTION_AVATAR_SIZE + INDENTS.middle
