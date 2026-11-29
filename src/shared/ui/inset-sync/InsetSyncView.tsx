import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { areSameInsets } from '../layout/lib/insetsCacheDedupe'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { toFallbackPadding, toNativePadding, toNativePixels } from './paddingDomains'
import { type InsetSyncEvent, type PaddingInsets } from './types'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

const filterByEdges = (insets: PaddingInsets, edges: InsetSyncEdge[]): PaddingInsets => ({
  left: edges.includes('left') ? insets.left : 0,
  right: edges.includes('right') ? insets.right : 0,
  top: edges.includes('top') ? insets.top : 0,
})

// The event has no bottom edge and the wrapper never pads it; zero it always.
const withZeroBottom = (insets: PaddingInsets) => ({ bottom: 0, ...insets })

const isSamePaddingInsets = (current: PaddingInsets, next: PaddingInsets): boolean =>
  current.top === next.top && current.left === next.left && current.right === next.right

/**
 * Safe-area wrapper for the full-screen roots. The padding is EVENT-FIRST: the
 * native `onInsetsChanged` values are read synchronously at their own frame and
 * do not depend on `useWindowDimensions`, so they win the first commit after a
 * rotation — on a slow device the dimensions event can land a second late.
 * `useOrientationInsets()` seeds and backs the padding up; once it carries the
 * same values the event overlay is dropped.
 *
 * On the native path the committed Yoga padding carries the TOP ONLY. Fabric
 * relayouts the committed tree on a window resize without any JS commit, using
 * the still-committed Yoga padding: stale landscape laterals there would measure
 * the content narrow at the new portrait width. The laterals are therefore owned
 * by the native view, which places its single content child at the padded
 * content box on dispatch, on every traversal and after every commit — the
 * `paddingInsets` prop re-asserts that placement. Without the module (iOS/web)
 * the wrapper keeps the full Yoga padding and there is nothing to re-assert.
 * The event feeds the cache too: it carries raw pixels while the cache is a dp
 * domain, so values are converted here.
 * @param root0 - Component props.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the wrapper pads and the native view places.
 */
export const InsetSyncView = ({
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  const { currentTheme } = useTheme()
  const hookInsets = useOrientationInsets()
  const [eventInsets, setEventInsets] = useState<null | PaddingInsets>(null)
  const insets = eventInsets ?? hookInsets
  const { left, right, top } = insets

  // The hook caught up: drop the event overlay so later hook-only changes apply.
  // A render-phase adjustment drops the derived state before the commit.
  if (
    eventInsets !== null &&
    areSameInsets(withZeroBottom(eventInsets), withZeroBottom(filterByEdges(hookInsets, edges)))
  )
    setEventInsets(null)

  // The wrapper paints the theme background so the padded region — and the
  // lateral strips the native placement owns — matches the screens.
  const frameStyle = [styles.fill, { backgroundColor: currentTheme.background }]

  useEffect(() => {
    console.log(`[INSETSYNC][JS] wrapper insets(dp)=(${left},${top},${right})`)
  }, [left, top, right])

  // The native event reads WindowInsets in raw pixels; the cache stores dp, so
  // the whole payload — edges and frame — is divided by the pixel ratio. The
  // same dp values feed the wrapper padding, bypassing the late JS dimensions.
  const handleInsetsChanged = useCallback(
    ({ nativeEvent }: InsetSyncEvent) => {
      const scale = PixelRatio.get()
      const dpInsets: PaddingInsets = {
        left: nativeEvent.left / scale,
        right: nativeEvent.right / scale,
        top: nativeEvent.top / scale,
      }

      recordInsets(
        withZeroBottom(dpInsets),
        nativeEvent.frameWidth / scale,
        nativeEvent.frameHeight / scale,
        'native-event',
      )

      const next = filterByEdges(dpInsets, edges)
      setEventInsets(previous => {
        if (previous !== null && isSamePaddingInsets(previous, next)) return previous

        return next
      })
    },
    [edges],
  )

  if (!NativeInsetSyncView)
    return <View style={[frameStyle, toFallbackPadding(insets, edges)]}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      debugLogging={debugLogging}
      onInsetsChanged={handleInsetsChanged}
      style={[frameStyle, toNativePadding(insets, edges)]}
      paddingInsets={toNativePixels(filterByEdges(insets, edges))}
    >
      <View style={styles.fill}>{children}</View>
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
