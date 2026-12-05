import { PixelRatio } from 'react-native'
import { type InsetSyncEdge } from './edges'
import { type PaddingInsets } from './types'

/**
 * Dp → the raw pixels of the committed Yoga padding sent to the native view.
 * Those values ARE the placement target — the box Yoga measured the content
 * with — not just a commit witness.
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

/**
 * Applies the enabled edges; a disabled edge contributes zero padding.
 * @param insets - Insets to filter.
 * @param edges - Edges the wrapper pads.
 */
export const filterByEdges = (insets: PaddingInsets, edges: InsetSyncEdge[]): PaddingInsets => ({
  left: edges.includes('left') ? insets.left : 0,
  right: edges.includes('right') ? insets.right : 0,
  top: edges.includes('top') ? insets.top : 0,
})
