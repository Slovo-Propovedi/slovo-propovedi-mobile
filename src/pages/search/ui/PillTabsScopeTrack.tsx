import { type ReactNode } from 'react'
import { View } from 'react-native'
import { GlassSurface } from 'shared/ui'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { styles } from './PillTabs.styles'

/**
 * The scope variant's track: a full glass pill that hosts the segments. Depth
 * comes from the shared glass surface — no themed slab and no shadow stack.
 * @param root0 - Track props.
 * @param root0.children - The scope segments.
 * @param root0.stretch - Full-width track with equal segments.
 * @param root0.trackHeight - Track height; the glass capsule fills it.
 * @returns The glass track wrapper.
 */
export const PillTabsScopeTrack = ({
  children,
  stretch,
  trackHeight,
}: {
  children: ReactNode
  stretch: boolean
  trackHeight: number
}) => {
  const { isLight } = useTheme()

  return (
    <View style={stretch ? styles.scopeTrackWrapper : undefined}>
      <View
        testID='pill-tabs-track'
        style={[styles.track, stretch && styles.trackStretch, { height: trackHeight }]}
      >
        {/* The scope track sits inside the page's own Android blur target: a
            real page blur would blur itself and crash in HWUI (see
            `SearchPageField`). Tint + rim + sheen carry the depth. */}
        <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
        {children}
      </View>
    </View>
  )
}
