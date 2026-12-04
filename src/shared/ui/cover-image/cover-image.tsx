import { Image, type ImageTransition } from 'expo-image'
import { type ReactNode, useState } from 'react'
import {
  type ImageStyle,
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { useBlurhashPlaceholder } from './useBlurhashPlaceholder'
import { useCoverLoadSlot } from './useCoverLoadSlot'
import { useCoverSource } from './useCoverSource'
import { useNearViewport } from './useNearViewport'

// On web the startup splash hides #root while cached sections mount, so a lazy <img>
// defers indefinitely until an unrelated re-render. Viewport gating is done by
// `useNearViewport` instead, and the <img> itself always loads eagerly there.
// `loading='lazy'` is therefore only ever passed on native.
const getLoadingMode = (eager: boolean): 'eager' | 'lazy' =>
  Platform.OS === 'web' || eager ? 'eager' : 'lazy'

// A cover view is resized (and its drawable re-requested) whenever the slider
// relayouts it, e.g. on a rotation. expo-image treats that re-request as a new
// source and replays the crossfade; when the drawable came from the cache the
// image is already there, so the replay only reads as a flash. Skip the
// transition for cache hits and keep it for genuinely fresh (network) images.
const getTransition = (duration: number): ImageTransition | number =>
  duration === 0 ? 0 : { duration, skipOnCacheHit: 'all' }

// Non-eager covers show the backend's card-size preview (falling back to the
// original on error, see `useCoverSource`) and wait for a slot in the shared cover queue (at most 5 load at a
// time) and, on web, until they come near the viewport; the theme skeleton (or a
// decoded BlurHash, when the server sent one) shows meanwhile. Eager covers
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
  imageStyle,
  style,
  testID,
  transition = 200,
  uri,
}: {
  /** Known target width/height; otherwise measured from the container layout. */
  aspectRatio?: null | number
  /** Server-computed cover BlurHash, painted under the image while it loads. */
  blurhash?: null | string
  blurRadius?: number
  children?: ReactNode
  eager?: boolean
  imageStyle?: StyleProp<ImageStyle>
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
  const isWaiting = !slot.isGranted && (eager || isNear)
  // The preview must be shaped like the cover it will be swapped out of, so the
  // same `cover` fit centres both layers and the swap does not jump. Interim
  // source (0.24.5): the explicit prop or the measured container. Once the
  // 0.24.6 CoverDto.imageWidth/imageHeight regen lands, call sites pass the
  // ORIGINAL image aspect here; the decode cache already keys by hash+dims, so
  // only this source changes.
  const placeholderAspectRatio = aspectRatio ?? measuredAspectRatio
  const placeholder = useBlurhashPlaceholder(blurhash, isWaiting, placeholderAspectRatio)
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
          onLoad={slot.loaded}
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
