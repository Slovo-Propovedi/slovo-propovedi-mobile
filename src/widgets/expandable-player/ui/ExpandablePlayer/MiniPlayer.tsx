import { forwardRef, useCallback, useRef } from 'react'
import { View, type ViewInstance } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { useDomArrowGroup } from 'shared/lib/arrow-group'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { focusPreviousRegionEntry } from 'shared/lib/list-navigation'
import { focusPreviousCycleStopFromPill } from 'shared/lib/tab-cycle'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { GlassIsland, usePageBlurTarget } from 'shared/ui'
import { useIsWideLayout, useLayoutBaseWidth, WIDE_MINI_PLAYER_MAX_WIDTH } from 'shared/ui/layout'
import { useMiniPillDpadGate } from '../../lib/useMiniPillDpadGate'
import { miniPillColumnStyle } from './commonStyles'
import { getMiniPillElementCount, MiniPillFocusProvider } from './miniPillFocusContext'
import { MiniPlayerContent } from './MiniPlayerContent'
import { type MiniPlayerProps } from './MiniPlayerProps'
import { MINI_PLAYER_ROW_ROLE } from './miniPlayerRole'

export const MiniPlayer = forwardRef<ViewInstance, MiniPlayerProps>(
  (
    {
      audio,
      barCollapsed,
      currentTheme,
      isCovered = false,
      isLight,
      isTucked,
      miniBarRestingStyle,
      miniBarStyle,
      miniPan,
      miniStyle,
      miniStyles,
      onPlayPause,
      onPress,
      playing,
      playlist,
      showSpinner,
      tuckStyle,
    },
    ref,
  ) => {
    // The pill floats over the page (search overlay included), never under it,
    // so it frosts the page target instead of the chrome's.
    const pageBlurTarget = usePageBlurTarget()
    // Wide windows move the transport cluster left of the artwork (Apple Music
    // order); phones keep the compact artwork/title/single-play row.
    const isWideLayout = useIsWideLayout()
    // The pill is positioned inside this natively centred column, and the wide
    // pill is SIZED on the same column (`getWideMiniPlayerGeometry`), so it can
    // never span outside its host: the touch bands beside the column stay alive.
    const columnMaxWidth = Math.min(useLayoutBaseWidth(), WIDE_MINI_PLAYER_MAX_WIDTH)
    // Non-touch platforms have no touch entry: focus lives on the pill's
    // buttons (the island is not a keyboard/Tab stop or a D-pad target), while
    // a mouse click on the island body still expands the player.
    const isNonTouch = useNonTouchPlatform()
    const focusGate = useMiniPillDpadGate({
      elementCount: getMiniPillElementCount({
        isNonTouch,
        isWideLayout,
      }),
      enabled: !isCovered,
      isNonTouch,
    })
    const pillNodeRef = useRef<null | ViewInstance>(null)
    const focusPrecedingRegionEntry = useCallback(() => {
      const pill = pillNodeRef.current
      // Merged compact line: the tab-bar circle sits immediately before the
      // pill in visual order, so backward exits to that cycle stop first.
      if (!isWideLayout && barCollapsed && focusPreviousCycleStopFromPill(pill)) return true
      if (focusPreviousRegionEntry(pill)) return true

      return focusPreviousCycleStopFromPill(pill)
    }, [barCollapsed, isWideLayout])
    const webArrowGroup = useDomArrowGroup({
      containerTabStop: !isNonTouch && !isCovered,
      hintGroup: 'pill',
      onShiftTabFromContainer: focusPrecedingRegionEntry,
      orientation: 'horizontal',
    })
    const setGateAndWebRef = useMergedRef(focusGate.hostRef, webArrowGroup.containerRef)
    const setPillNodeRef = useMergedRef(pillNodeRef, setGateAndWebRef)
    const setHostRef = useMergedRef(ref, setPillNodeRef)

    return (
      <View pointerEvents='box-none' style={[miniPillColumnStyle, { maxWidth: columnMaxWidth }]}>
        <MiniPillFocusProvider value={focusGate.getElementTarget}>
          <GestureDetector gesture={miniPan}>
            <GlassIsland
              ref={setHostRef}
              onPress={onPress}
              {...(focusGate.hostTarget ?? {})}
              isLight={isLight}
              blurTarget={pageBlurTarget}
              accessibilityRole={MINI_PLAYER_ROW_ROLE}
              onKeyDown={webArrowGroup.containerProps.onKeyDown}
              tabIndex={isNonTouch || isCovered ? -1 : undefined}
              hostStyle={[
                miniStyles.miniContainer,
                // Wide geometry is pinned to the expanded pose: only fold the compact inset.
                !isWideLayout && barCollapsed && miniStyles.miniContainerCollapsed,
                isTucked && miniStyles.miniContainerTucked,
              ]}
              animatedStyle={[
                miniStyle,
                // Animated geometry wins at the NATIVE level. The React resting style
                // comes after it so the SHADOW TREE always carries the settled bar
                // geometry (#63); the transform-only tuckStyle follows last.
                miniBarStyle,
                miniBarRestingStyle,
                tuckStyle,
              ]}
            >
              <MiniPlayerContent
                audio={audio}
                playing={playing}
                onExpand={onPress}
                playlist={playlist}
                miniStyles={miniStyles}
                onPlayPause={onPlayPause}
                showSpinner={showSpinner}
                currentTheme={currentTheme}
                isWideLayout={isWideLayout}
              />
            </GlassIsland>
          </GestureDetector>
        </MiniPillFocusProvider>
      </View>
    )
  },
)
MiniPlayer.displayName = 'MiniPlayer'
