import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage } from 'shared/ui'

/**
 * The single painted cover frame shared by the morph layer and the queue row's
 * resting slot. Downscaling stays off: resizing the frame must only scale the
 * already-decoded bitmap, never re-decode and blank the cover mid-flight.
 * @param root0 - Square props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.onDisplay - Reports that the cover image is on screen.
 * @param root0.onError - Reports that the cover image failed to load.
 */
export const ArtworkSquare = ({
  audio,
  backgroundColor,
  blurhash,
  onDisplay,
  onError,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  onDisplay?: () => void
  onError?: () => void
}) => (
  <CoverImage
    eager
    transition={0}
    aspectRatio={1}
    onError={onError}
    uri={audio.artwork}
    blurhash={blurhash}
    onDisplay={onDisplay}
    allowDownscaling={false}
    style={[StyleSheet.absoluteFill, backgroundColor ? { backgroundColor } : null]}
  />
)
