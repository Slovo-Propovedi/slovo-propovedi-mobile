import { type StyleProp, View, type ViewStyle } from 'react-native'
import { type createMiniStyles } from './miniStyles'

const MINI_ARTWORK_SLOT_TEST_ID = 'mini-artwork-slot'
const MINI_TITLE_SLOT_TEST_ID = 'mini-title-slot'

/**
 * Artwork and title slot placeholders of the mini pill. The single persistent
 * cover and persistent title block own the imagery and text across the mini →
 * fullscreen flight; these slots reserve their exact layout geometry.
 * @param root0 - Slot props.
 * @param root0.miniStyles - Pill styles built for the active theme.
 * @param root0.style - Layout overrides of the hosting row (wide-layout seam).
 */
export const MiniPlayerTrackInfo = ({
  miniStyles,
  style,
}: {
  miniStyles: ReturnType<typeof createMiniStyles>
  style?: StyleProp<ViewStyle>
}) => (
  <View style={[miniStyles.miniTrackInfo, style]}>
    <View style={miniStyles.miniCover} testID={MINI_ARTWORK_SLOT_TEST_ID} />
    <View testID={MINI_TITLE_SLOT_TEST_ID} style={miniStyles.miniTextContainer} />
  </View>
)
