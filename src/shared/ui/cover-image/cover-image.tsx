import { Image } from 'expo-image'
import { type ReactNode, useState } from 'react'
import {
  type ImageStyle,
  type LayoutChangeEvent,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { getCoverAspectRatio, resolvePlaceholderAspectRatio } from './coverAspectRatio'
import { getLoadingMode, getTransition } from './coverImageMode'
import { useBlurhashPlaceholder } from './useBlurhashPlaceholder'
import { useCoverLoadSlot } from './useCoverLoadSlot'
import { useCoverPaintLifecycle } from './useCoverPaintLifecycle'
import { useCoverSource } from './useCoverSource'
import { useNearViewport } from './useNearViewport'

// Non-eager covers show the backend's card-size preview (falling back to the
// original on error, see `useCoverSource`) and wait for a slot in the shared cover queue (at most 5 load at a
// time) and, on web, until they come near the viewport; the theme skeleton (or a
// decoded BlurHash, when the server sent one) shows meanwhile, and the placeholder
// stays until the real image paints for eager and lazy covers alike. Eager covers
// (player) skip both and load at high priority.
//
// expo-image `Image` does not support children: it warns, drops them on web and
// forwards them to the native image view on Android. Overlays are therefore rendered
// as siblings above an absolutely-positioned image inside a clipping container.
export const CoverImage = ({
  aspectRatio,
  blurhash,
  blurRadius,
  children,
  eager = false,
  imageHeight,
  imageStyle,
  imageWidth,
  style,
  testID,
  transition = 200,
  uri,
}: {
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
  style?: StyleProp<ViewStyle>
  testID?: string
  transition?: number
  uri?: null | string
}) => {
  const { currentTheme } = useTheme()
  const cover = useCoverSource(uri, eager)
  const { isNear, ref } = useNearViewport(!eager)
  const slot = useCoverLoadSlot(!eager && isNear, cover.source)
  const [measuredAspectRatio, setMeasuredAspectRatio] = useState<null | number>(null)
  const { handleLoad, isPlaceholderVisible } = useCoverPaintLifecycle({
    eager,
    isNear,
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
  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    if (height <= 0 || width <= 0) return

    setMeasuredAspectRatio(width / height)
  }

  return (
    <View
      ref={ref}
      onLayout={handleLayout}
      style={[styles.container, { backgroundColor: currentTheme.skeleton }, style]}
    >
      {placeholder ? (
        <Image
          transition={0}
          contentFit='cover'
          cachePolicy='memory'
          pointerEvents='none'
          source={{ uri: placeholder }}
          style={[StyleSheet.absoluteFill, imageStyle]}
          testID={testID === undefined ? undefined : `${testID}-blurhash`}
        />
      ) : null}
      {(eager || slot.isGranted) && (
        <Image
          testID={testID}
          contentFit='cover'
          onLoad={handleLoad}
          blurRadius={blurRadius}
          cachePolicy='memory-disk'
          source={{ uri: cover.source }}
          recyclingKey={uri || undefined}
          loading={getLoadingMode(eager)}
          priority={eager ? 'high' : 'low'}
          transition={getTransition(transition)}
          style={[StyleSheet.absoluteFill, imageStyle]}
          onError={cover.isThumbnail ? cover.fallBackToOriginal : slot.release}
        />
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
})
