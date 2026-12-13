import { Platform, StyleSheet } from 'react-native'
import { COLORS, FONT_SIZES, INDENTS, RADIUSES, type ThemeColors, withAlpha } from 'shared/ui/theme'
import { webNoFocusOutlineStyle } from 'shared/ui/webFocusOutline'

const CARD_ARTWORK_SIZE_RATIO = 0.25
const ROW_FOCUSED_ALPHA = 0.12

// Card rows carry a large cover (as on the user playlist screen); the separator
// offset on that screen is derived from this size, so it must stay public. The
// caller supplies the layout base (`useLayoutBaseWidth`) so the size follows a
// real resize; reading the window at call time was not reactive.
export const getListItemCardArtworkSize = (baseWidth: number): number =>
  baseWidth * CARD_ARTWORK_SIZE_RATIO

// Cover size of the `surface` rows used across the admin section screens. Only
// `surfaceArtwork` below consumes it now: user-facing rows match the larger
// `getListItemCardArtworkSize()` instead.
const SURFACE_ARTWORK_SIZE = 56

// `isFocusGated` rows draw the `focused` tint as their focus indicator, so the
// browser ring must not stack on top of it; ungated rows keep the UA outline —
// it is their only focus indication.
export const createListItemBaseStyles = (
  theme: ThemeColors,
  baseWidth: number,
  isFocusGated = false,
) => {
  const cardArtworkSize = getListItemCardArtworkSize(baseWidth)
  // Both row variants host the row pressable, so both suppress the UA ring.
  const webFocusSuppression = isFocusGated && Platform.OS === 'web' ? webNoFocusOutlineStyle : {}

  return StyleSheet.create({
    body: {
      flex: 1,
    },
    card: {
      alignItems: 'center',
      // Transparent row: like the track rows, the card carries no fill or
      // radius, and the caller (or a consumer style) adds the gutter margin.
      flexDirection: 'row',
      paddingHorizontal: INDENTS.middle,
      paddingVertical: INDENTS.medium,
      ...webFocusSuppression,
    },
    cardArtwork: {
      borderRadius: RADIUSES.low,
      height: cardArtworkSize,
      width: cardArtworkSize,
    },
    cardBody: {
      flex: 1,
      justifyContent: 'center',
    },
    cardSubtitle: {
      color: theme.textMuted,
      fontSize: FONT_SIZES.md,
      marginTop: INDENTS.low,
    },
    cardTitle: {
      color: theme.text,
      fontSize: FONT_SIZES.h3,
      fontWeight: '600',
    },
    focused: {
      backgroundColor: withAlpha(theme.primary, ROW_FOCUSED_ALPHA),
    },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: INDENTS.medium,
    },
    surface: {
      alignItems: 'center',
      backgroundColor: theme.surface,
      borderColor: 'transparent',
      borderRadius: RADIUSES.middle,
      borderWidth: 1,
      flexDirection: 'row',
      gap: INDENTS.medium,
      marginBottom: INDENTS.medium,
      padding: INDENTS.medium,
      ...webFocusSuppression,
    },
    surfaceArtwork: {
      backgroundColor: COLORS.disabled,
      borderRadius: RADIUSES.low,
      height: SURFACE_ARTWORK_SIZE,
      width: SURFACE_ARTWORK_SIZE,
    },
    surfaceSubtitle: {
      color: theme.textMuted,
      fontSize: FONT_SIZES.sm,
      marginTop: 2,
    },
    surfaceTitle: {
      color: theme.text,
      fontSize: FONT_SIZES.lg,
      fontWeight: '600',
    },
    texts: {
      flex: 1,
    },
  })
}
