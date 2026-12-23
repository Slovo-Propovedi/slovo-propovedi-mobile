import { INDENTS } from 'shared/ui/theme'

export const SUGGESTION_ICON_SIZE = 20

// The suggestion row is full-bleed, so it folds the result row's gutter and its
// own inner horizontal padding into one content inset: the icon/leading edge
// lands on the result row's artwork and the trailing label on its controls.
export const getSuggestionContentInset = (rowGutter: number) => rowGutter + INDENTS.middle

// Where the value text starts: after the content inset, the magnifier and its gap.
export const getSuggestionTextIndent = (rowGutter: number) =>
  getSuggestionContentInset(rowGutter) + SUGGESTION_ICON_SIZE + INDENTS.middle
