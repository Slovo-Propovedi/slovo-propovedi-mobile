import { useAtom } from '@reatom/npm-react'
import { useCallback } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { useOnboardingTargetRef } from 'features/onboarding'
import { isSearchChromeRetractAtom } from 'features/sermon-search/@x/barMorph'
import { SermonPlayerControls } from 'entities/player'
import { markArrowHintScope } from 'shared/lib/arrow-group/arrowHint'
import { PLAYER_TRANSPORT_ATTRIBUTE, useDomMarkerRef } from 'shared/lib/tab-cycle'
import { COLORS, useTheme } from 'shared/ui/theme'
import { useExpandFocusInert } from '../FullscreenContent/expandStagingContext'
import { type FullscreenControlsFocus } from '../FullscreenContent/fullscreenControlsFocus.types'
import { getTransportHitSlop } from './getTransportHitSlop'
import { useMiniPillMemberRoot } from './miniPillFocusContext'
import { usePersistentTransportFocus } from './usePersistentTransportFocus'
import { usePersistentTransportSeek } from './usePersistentTransportSeek'
import { usePersistentTransportStyle } from './usePersistentTransportStyle'

/**
 * The single continuously mounted transport of the player: on compact it rests
 * as the mini pill's play button, on wide as the fullscreen trio at the pill's
 * transport slots; it flies with the expand choreography and arrives as the
 * fullscreen transport row at p = 1. Never remounts across expand/collapse.
 * @param root0 - Persistent transport props.
 * @param root0.expanded - Whether the fullscreen player is open.
 * @param root0.focusChain - Fullscreen controls focus chain (TV).
 * @param root0.isExpandedSettled - Whether the expand flight has settled.
 * @param root0.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const PersistentTransport = ({
  expanded,
  focusChain,
  isExpandedSettled,
  morphProgress,
  progress,
  tabBarHeight,
}: {
  expanded: boolean
  focusChain?: FullscreenControlsFocus
  isExpandedSettled: boolean
  morphProgress?: SharedValue<number>
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { currentTheme } = useTheme()
  const [isPillHidden] = useAtom(isSearchChromeRetractAtom)
  const isFlight = expanded !== isExpandedSettled
  const inertProps = useExpandFocusInert()
  const zeroMorph = useSharedValue(0)
  const { focusSlots, isWideLayout } = usePersistentTransportFocus({
    expanded,
    focusChain,
    isExpandedSettled,
  })
  const { startSeek, stopSeek } = usePersistentTransportSeek(expanded)
  const { anchorStyle, iconColorStyle, nextStyle, playStyle, prevStyle, rowStyle } =
    usePersistentTransportStyle({
      currentTheme,
      morphProgress: morphProgress ?? zeroMorph,
      progress,
      tabBarHeight,
    })
  const hitSlop = getTransportHitSlop(isWideLayout)
  const controlsTargetRef = useOnboardingTargetRef('player-fullscreen.controls')
  const playTargetRef = useOnboardingTargetRef('player.mini-play-pause')
  const transportMarkerRef = useDomMarkerRef(PLAYER_TRANSPORT_ATTRIBUTE)
  const memberRootRef = useMiniPillMemberRoot()
  const setLayerRef = useCallback(
    (node: null | ViewInstance) => {
      transportMarkerRef(node)
      if (memberRootRef !== null) memberRootRef.current = node
      if (node !== null) markArrowHintScope(node, 'pill')
    },
    [memberRootRef, transportMarkerRef],
  )
  const hiddenSide = !isWideLayout && !expanded
  const sideSlot = (style: typeof prevStyle) => ({
    accessibilityElementsHidden: hiddenSide,
    importantForAccessibility: hiddenSide ? ('no-hide-descendants' as const) : undefined,
    inert: hiddenSide,
    layerHitSlop: hitSlop.sideLayerHitSlop,
    layerStyle: style,
    pointerEvents: hiddenSide ? ('none' as const) : undefined,
  })
  const pointerEvents = isPillHidden || isFlight ? 'none' : 'box-none'

  return (
    <Animated.View
      ref={setLayerRef}
      {...inertProps}
      style={styles.layer}
      pointerEvents={pointerEvents}
      accessibilityElementsHidden={isPillHidden}
      importantForAccessibility={isPillHidden ? 'no-hide-descendants' : 'yes'}
    >
      <View style={anchorStyle} pointerEvents='none' ref={controlsTargetRef} />
      <SermonPlayerControls
        style={rowStyle}
        variant='fullscreen'
        focusSlots={focusSlots}
        onPressOutSeek={expanded ? stopSeek : undefined}
        onLongPressSeek={expanded ? startSeek : undefined}
        chrome={{
          buttonColor: expanded ? COLORS.white : currentTheme.text,
          buttonHitSlop: hitSlop.buttonHitSlop,
          iconColorStyle,
          slot: {
            next: sideSlot(nextStyle),
            play: {
              layerHitSlop: hitSlop.playLayerHitSlop,
              layerRef: playTargetRef,
              layerStyle: playStyle,
            },
            prev: sideSlot(prevStyle),
          },
        }}
      />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    position: 'absolute',
  },
})
