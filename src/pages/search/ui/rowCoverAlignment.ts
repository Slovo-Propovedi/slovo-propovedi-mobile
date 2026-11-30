import { INDENTS } from 'shared/ui/theme'

// A result/history row cover starts at the row's own 12pt padding, while the
// search field starts at its 16pt margin. This extra 4pt outside the rows moves
// their cover left edges onto the field's left edge without touching the shared
// track-list row geometry used by the Listen screen.
export const ROW_COVER_ALIGNMENT_PADDING = INDENTS.medium - INDENTS.middle
