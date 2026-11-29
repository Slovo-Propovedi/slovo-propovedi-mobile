import { PixelRatio } from 'react-native'
import { type InsetSyncEdge } from './edges'
import { type PaddingInsets } from './types'

/**
 * Fallback (iOS/web/no module): the wrapper owns all three edges in Yoga.
 * @param insets - Applied dp insets.
 * @param edges - Edges the wrapper pads.
 */
export const toFallbackPadding = (insets: PaddingInsets, edges: InsetSyncEdge[]) => ({
  paddingLeft: edges.includes('left') ? insets.left : 0,
  paddingRight: edges.includes('right') ? insets.right : 0,
  paddingTop: edges.includes('top') ? insets.top : 0,
})

/**
 * Native path: the committed Yoga domain carries the top only. Fabric relayouts
 * the committed tree on a window resize without a JS commit, and stale laterals
 * there would measure the content narrow at the new width; the laterals are
 * native-owned by the placement. An explicit 0 also clears the laterals the
 * native dispatch applied.
 * @param insets - Applied dp insets.
 * @param edges - Edges the wrapper pads (only the top reaches Yoga here).
 */
export const toNativePadding = (insets: PaddingInsets, edges: InsetSyncEdge[]) => ({
  paddingLeft: 0,
  paddingRight: 0,
  paddingTop: edges.includes('top') ? insets.top : 0,
})

/**
 * Dp → the raw pixels of the native commit trigger. The placement target stays
 * the last dispatched insets; these values only witness that a commit landed.
 * @param insets - Applied dp insets.
 */
export const toNativePixels = (insets: PaddingInsets): PaddingInsets => {
  const scale = PixelRatio.get()

  return {
    left: Math.round(insets.left * scale),
    right: Math.round(insets.right * scale),
    top: Math.round(insets.top * scale),
  }
}
