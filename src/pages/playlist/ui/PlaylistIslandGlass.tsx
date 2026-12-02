import { type ReactNode, useRef, useState } from 'react'
import {
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { GlassSurface, SLIDER_REST_INSET } from 'shared/ui'
import { RADIUSES } from 'shared/ui/theme'
import { getIslandMargin } from '../lib/islandInset'

/**
 * Shared host frame of the playlist top-bar islands. It renders the app-wide
 * `GlassSurface` with no explicit blur target, so it inherits the page target
 * exactly like the tab bar and the mini player. The native header is a sibling
 * of the page's `BlurTargetView`, never its descendant, so the Android dimezis
 * blur is safe here (the page-owned hero buttons do opt out with `null`).
 *
 * The native header already pads its subviews (~16dp per platform), so the
 * gutter is derived: the host measures its real screen-edge gap and keeps only
 * the difference to `SLIDER_REST_INSET`. The header band sits outside
 * `InsetSyncView`, so lateral safe-area insets never reach it.
 *
 * Only size/shape and spacing belong to the caller: the glass treatment is the
 * shared recipe, never a per-island fill or rim.
 * @param props - Island content, theme, host geometry and screen edge.
 * @param props.children - Buttons rendered above the glass.
 * @param props.edge - Screen edge the island hugs; selects the measured gutter.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.style - Host geometry (circle vs capsule); not glass styling.
 * @param props.testID - Host identity for tests.
 */
export const PlaylistIslandGlass = ({
  children,
  edge,
  isLight,
  style,
  testID,
}: {
  children: ReactNode
  edge: 'left' | 'right'
  isLight: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}) => {
  const hostRef = useRef<ViewInstance>(null)
  const [margin, setMargin] = useState(0)
  const { width: windowWidth } = useWindowDimensions()

  const handleLayout = () => {
    const host = hostRef.current
    if (!host || typeof host.measureInWindow !== 'function') return

    host.measureInWindow((x, _y, width) => {
      const gap = edge === 'left' ? x : windowWidth - (x + width)
      setMargin(current => getIslandMargin(current, gap, SLIDER_REST_INSET))
    })
  }

  const edgeStyle = edge === 'left' ? { marginLeft: margin } : { marginRight: margin }

  return (
    <View
      ref={hostRef}
      testID={testID}
      onLayout={handleLayout}
      style={[styles.host, edgeStyle, style]}
    >
      <GlassSurface isLight={isLight} radius={RADIUSES.round} />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  host: {
    borderRadius: RADIUSES.round,
    position: 'relative',
  },
})
