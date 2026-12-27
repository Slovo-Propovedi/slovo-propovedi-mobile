import { StyleSheet, View } from 'react-native'
import { BlurhashBackground } from './BlurhashBackground'

const SCRIM_COLOR = 'rgba(0, 0, 0, 0.3)'

/**
 * Painted content of the player backdrop: the blurhash artwork stretched cover
 * over its theme fallback, plus the scrim once the hash is displayed.
 * Visibility (the crossfade opacity and the decode gate) belongs to the host —
 * the flight layer must apply it OUTSIDE the SVG `ForeignObject` clip because
 * native ForeignObject draws child views through `View.draw`, dropping their
 * alpha.
 * @param root0 - Content props.
 * @param root0.blurhash - Resolved artwork BlurHash.
 * @param root0.fallbackColor - Theme surface painted while there is no hash.
 * @param root0.isPainted - Whether the hash is displayed (scrim gate).
 * @param root0.onPainted - Marks the hash painted from the image display/error events.
 */
export const PlayerBackdropContent = ({
  blurhash,
  fallbackColor,
  isPainted,
  onPainted,
}: {
  blurhash: null | string | undefined
  fallbackColor: string
  isPainted: boolean
  onPainted: () => void
}) => (
  <>
    <BlurhashBackground
      blurhash={blurhash}
      onError={onPainted}
      onDisplay={onPainted}
      fallbackColor={fallbackColor}
    />
    {isPainted && <View pointerEvents='none' style={styles.scrim} />}
  </>
)

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: SCRIM_COLOR,
  },
})
