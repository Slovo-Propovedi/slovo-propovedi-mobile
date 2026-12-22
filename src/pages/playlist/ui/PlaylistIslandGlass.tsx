import { type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { markPageHeader } from 'shared/lib/dom/pageHeader'
import { GlassPill, type GlassPillShape } from 'shared/ui'
import { ISLAND_MARGIN } from '../lib/islandInset'

const LEFT_EDGE_STYLE: ViewStyle = { marginLeft: ISLAND_MARGIN }
const RIGHT_EDGE_STYLE: ViewStyle = { marginRight: ISLAND_MARGIN }

/**
 * Shared host frame of the playlist top-bar islands. It renders the shared
 * `GlassPill` with no explicit blur target: native-header instances inherit
 * the page target exactly like the tab bar and the mini player (the native
 * header is a sibling of the page's `BlurTargetView`). On wide layouts the
 * floating header renders the same islands inside the page's `BlurBackdrop`,
 * whose subtree masks the provider target, so they safely keep the tint
 * fallback instead of blurring their own ancestor; the page-owned hero buttons
 * and the search pill opt out explicitly with `blurTarget={null}`.
 *
 * The native header already pads its subviews (~16dp per platform), so the
 * island adds the static difference to `SLIDER_REST_INSET` before the first
 * paint — never a measured margin that would land a frame later and shift the
 * island. The header band sits outside `InsetSyncView`, so lateral safe-area
 * insets never reach it.
 *
 * Only size/shape and spacing belong to the caller: the glass treatment is the
 * shared recipe, never a per-island fill or rim.
 * @param props - Island content, theme, shape, host geometry and screen edge.
 * @param props.children - Buttons rendered above the glass.
 * @param props.edge - Screen edge the island hugs; selects the gutter side.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.shape - Pill shape; a circle centres/clips, a capsule lays out its row.
 * @param props.style - Host geometry (size, spacing); not glass styling.
 * @param props.testID - Host identity for tests.
 */
export const PlaylistIslandGlass = ({
  children,
  edge,
  isLight,
  shape,
  style,
  testID,
}: {
  children: ReactNode
  edge: 'left' | 'right'
  isLight: boolean
  shape: GlassPillShape
  style?: StyleProp<ViewStyle>
  testID?: string
}) => {
  const edgeStyle = edge === 'left' ? LEFT_EDGE_STYLE : RIGHT_EDGE_STYLE

  return (
    <GlassPill
      shape={shape}
      testID={testID}
      isLight={isLight}
      ref={markPageHeader}
      style={[edgeStyle, style]}
    >
      {children}
    </GlassPill>
  )
}
