import { type ReactNode, useCallback, useState } from 'react'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { areSameInsets } from '../layout/lib/insetsCacheDedupe'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { toNativePixels } from './paddingDomains'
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
 * native event is read synchronously at its own frame, so it wins the first
 * commit after a rotation; `useOrientationInsets()` seeds and backs it up,
 * dropping the event overlay once the hook matches.
 *
 * The committed Yoga padding carries the top and both laterals, so Yoga
 * measures the content at the inset edge at rest. The native view places its
 * single content child at the same box on dispatch, on every traversal and
 * after every commit (`paddingInsets` is the commit trigger): pre-commit
 * frames are placed, and at rest the placement is an idempotent no-op.
 * Fabric's commit-less resize relayout can still measure with the previous
 * orientation's laterals for ~0.2–0.3 s on a slow device — accepted over
 * measuring full-width and permanently clipping the content at the inset
 * edge. Without the module (iOS/web) the same Yoga padding applies and
 * nothing is placed; the event also feeds the cache (raw pixels → dp).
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

  // The hook caught up: drop the event overlay so later hook-only changes apply.
  // A render-phase adjustment drops the derived state before the commit.
  if (
    eventInsets !== null &&
    areSameInsets(withZeroBottom(eventInsets), withZeroBottom(filterByEdges(hookInsets, edges)))
  )
    setEventInsets(null)

  // The wrapper paints the theme background so the padded region — and the
  // lateral strips the padding owns — matches the screens.
  const appliedInsets = filterByEdges(insets, edges)
  const frameStyle = [
    styles.fill,
    { backgroundColor: currentTheme.background },
    {
      paddingLeft: appliedInsets.left,
      paddingRight: appliedInsets.right,
      paddingTop: appliedInsets.top,
    },
  ]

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

  if (!NativeInsetSyncView) return <View style={frameStyle}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      style={frameStyle}
      debugLogging={debugLogging}
      onInsetsChanged={handleInsetsChanged}
      paddingInsets={toNativePixels(appliedInsets)}
    >
      <View style={styles.fill}>{children}</View>
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
