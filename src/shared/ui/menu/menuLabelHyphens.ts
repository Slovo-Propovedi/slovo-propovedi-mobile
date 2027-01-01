// Soft hyphen (U+00AD): invisible unless the line breaks there, where the
// platform draws the hyphen glyph. Gives tile labels cross-platform syllable
// breaks (iOS has no RN hyphenation API, RNW drops CSS `hyphens`).
export const SOFT_HYPHEN = '\u00AD'

// Syllabified primary-tile labels: break opportunities only between syllables,
// like the iOS Music reference (Доба- / вить, Избран- / ное, Поде- / литься).
export const MENU_TILE_LABEL_HYPHENS: Readonly<Record<string, string>> = {
  Добавить: `До${SOFT_HYPHEN}ба${SOFT_HYPHEN}вить`,
  Избранное: `Из${SOFT_HYPHEN}бран${SOFT_HYPHEN}ное`,
  Поделиться: `По${SOFT_HYPHEN}де${SOFT_HYPHEN}лить${SOFT_HYPHEN}ся`,
}

/**
 * Hyphenates a primary-tile label with soft hyphens when it is one of the
 * known syllable-mapped labels; any other label passes through untouched.
 * @param label - Plain tile label.
 * @returns Label with soft hyphens at syllable boundaries.
 */
export const hyphenateMenuTileLabel = (label: string): string =>
  MENU_TILE_LABEL_HYPHENS[label] ?? label

/**
 * Removes soft hyphens so screen readers get the plain word.
 * @param label - Tile label possibly carrying soft hyphens.
 * @returns Label without soft hyphens.
 */
export const stripSoftHyphens = (label: string): string => label.replaceAll(SOFT_HYPHEN, '')
