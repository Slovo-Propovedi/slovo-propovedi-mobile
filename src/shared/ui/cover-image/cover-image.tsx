import { Image } from 'expo-image'
import { type ReactNode, useMemo } from 'react'
import { type ImageStyle, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { coverImageStyles } from './cover-image.styles'
import { getCoverAspectRatio, resolvePlaceholderAspectRatio } from './coverAspectRatio'
import { CoverBlurhashPlaceholder } from './CoverBlurhashPlaceholder'
import { getLoadingMode, getTransition } from './coverImageMode'
import { useBlurhashPlaceholder } from './useBlurhashPlaceholder'
import { useCoverLayout } from './useCoverLayout'
import { useCoverLoadSlot } from './useCoverLoadSlot'
import { useCoverPaintLifecycle } from './useCoverPaintLifecycle'
import { useCoverSource } from './useCoverSource'
import { useNearViewport } from './useNearViewport'

// Non-eager covers show the backend's card-size preview (falling back to the
// original on error, see `useCoverSource`) and wait for a slot in the shared cover queue (at most 5 load at a
// time) and, on web, until they come near the viewport; the theme skeleton (or a
// decoded BlurHash, when the server sent one) shows meanwhile, and the placeholder
// stays until the real image paints for eager and lazy covers alike. The BlurHash
// decodes in the first commit, so the grey skeleton never flashes ahead of it.
// Eager covers (player) skip the queue and load at high priority. expo-image
// `Image` does not support children: overlays render as siblings in a clipping box.
export const CoverImage = ({
  allowDownscaling = true,
  aspectRatio,
  blurhash,
  blurRadius,
  children,
  eager = false,
  imageHeight,
  imageStyle,
  imageWidth,
  onDisplay,
  onError,
  style,
  testID,
  transition = 200,
  uri,
}: {
  /**
   * Whether expo-image may re-decode at the view size when the frame resizes.
   * A resize with downscaling ON re-requests the drawable (a blank/skeleton
   * frame until the new decode lands); a hero keeps its decoded bitmap instead.
   */
  allowDownscaling?: boolean
  /** Explicit target width/height; otherwise measured from the container layout. */
  aspectRatio?: null | number
  /** Server-computed cover BlurHash, painted under the image while it loads. */
  blurhash?: null | string
  blurRadius?: number
  children?: ReactNode
  eager?: boolean
  /** Original cover image height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  imageStyle?: StyleProp<ImageStyle>
  /** Original cover image width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  /** Called once the real image is displayed on screen (not merely loaded). */
  onDisplay?: () => void
  /** Called when the cover image fails to load, after the fallback routes. */ onError?: () => void
  style?: StyleProp<ViewStyle>
  testID?: string
  transition?: number
  uri?: null | string
}) => {
  const { currentTheme } = useTheme()
  const cover = useCoverSource(uri, eager)
  // One stable source object per uri: expo-image treats a recreated object as a
  // possible new source, and a rotation must only resize the existing view, not
  // restart the load.
  const source = useMemo(() => ({ uri: cover.source }), [cover.source])
  const { isNear, ref } = useNearViewport(!eager)
  const slot = useCoverLoadSlot(!eager && isNear, cover.source)
  const { handleLayout, measuredAspectRatio } = useCoverLayout()
  const { handleDisplay, handleLoad, isPlaceholderVisible } = useCoverPaintLifecycle({
    eager,
    isNear,
    onDisplay,
    onLoaded: slot.loaded,
    source: cover.source,
  })
  // Shape the preview like the ORIGINAL cover so the swap does not shift: server
  // dimensions win (EXIF already applied), then the explicit prop, then the container.
  const coverAspectRatio = getCoverAspectRatio(imageWidth, imageHeight)
  const placeholderAspectRatio = resolvePlaceholderAspectRatio(
    coverAspectRatio,
    aspectRatio,
    measuredAspectRatio,
  )
  const placeholder = useBlurhashPlaceholder(blurhash, isPlaceholderVisible, placeholderAspectRatio)

  return (
    <View
      ref={ref}
      onLayout={handleLayout}
      style={[coverImageStyles.container, { backgroundColor: currentTheme.skeleton }, style]}
    >
      {placeholder ? (
        <CoverBlurhashPlaceholder
          uri={placeholder}
          imageStyle={imageStyle}
          testID={testID === undefined ? undefined : `${testID}-blurhash`}
        />
      ) : null}
      {(eager || slot.isGranted) && (
        <Image
          testID={testID}
          source={source}
          contentFit='cover'
          onLoad={handleLoad}
          blurRadius={blurRadius}
          cachePolicy='memory-disk'
          onDisplay={handleDisplay}
          recyclingKey={uri || undefined}
          loading={getLoadingMode(eager)}
          priority={eager ? 'high' : 'low'}
          allowDownscaling={allowDownscaling}
          transition={getTransition(transition)}
          style={[StyleSheet.absoluteFill, imageStyle]}
          onError={() => {
            cover.isThumbnail ? cover.fallBackToOriginal() : slot.release()
            onError?.()
          }}
        />
      )}
      {children}
    </View>
  )
}
