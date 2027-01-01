import { forwardRef, useCallback, useRef } from 'react'
import { View, type ViewInstance } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { useDomArrowGroup } from 'shared/lib/arrow-group'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { focusPreviousRegionEntry } from 'shared/lib/list-navigation'
import { focusPreviousCycleStopFromPill } from 'shared/lib/tab-cycle'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { GlassIsland } from 'shared/ui'
import { useIsWideLayout, useLayoutBaseWidth, WIDE_MINI_PLAYER_MAX_WIDTH } from 'shared/ui/layout'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { miniPillColumnStyle } from './commonStyles'
import { MiniPillFocusProvider, useMiniPillMemberRoot } from './miniPillFocusContext'
import { MiniPlayerContent } from './MiniPlayerContent'
import { type MiniPlayerProps } from './MiniPlayerProps'
import { MINI_PLAYER_ROW_ROLE } from './miniPlayerRole'

export const MiniPlayerView = forwardRef<
  ViewInstance,
  { focusGate: NonNullable<MiniPlayerProps['focusGate']> } & MiniPlayerProps
>(
  (
    {
      audio,
      barCollapsed,
      currentTheme,
      focusGate,
      isCovered = false,
      isLight,
      isTucked,
      miniBarRestingStyle,
      miniBarStyle,
      miniPan,
      miniStyles,
      onAddToPlaylist,
      onPress,
      playlist,
      progress,
      tuckStyle,
    },
    ref,
  ) => {
    // Wide windows move the transport left of the artwork; phones keep compact.
    const isWideLayout = useIsWideLayout()
    // The pill is SIZED on its natively centred column (`getWideMiniPlayerGeometry`)
    // and never spans outside it: the touch bands beside the column stay alive.
    const columnMaxWidth = Math.min(useLayoutBaseWidth(), WIDE_MINI_PLAYER_MAX_WIDTH)
    // Non-touch has no touch entry: focus lives on its buttons.
    const isNonTouch = useNonTouchPlatform()
    const pillNodeRef = useRef<null | ViewInstance>(null)
    const focusPrecedingRegionEntry = useCallback(() => {
      const pill = pillNodeRef.current
      // Merged compact line: the tab-bar circle sits immediately before the
      // pill in visual order, so backward exits to that cycle stop first.
      if (!isWideLayout && barCollapsed && focusPreviousCycleStopFromPill(pill)) return true
      if (focusPreviousRegionEntry(pill)) return true

      return focusPreviousCycleStopFromPill(pill)
    }, [barCollapsed, isWideLayout])
    // The persistent transport layer is a DOM sibling: it joins this group
    // through the shared member root, keeping the pill island the canonical
    // container, tab stop and hint anchor.
    const memberRootRef = useMiniPillMemberRoot()
    const webArrowGroup = useDomArrowGroup({
      containerTabStop: !isNonTouch,
      disarmed: isCovered,
      hintGroup: 'pill',
      memberRootRef: memberRootRef ?? undefined,
      onShiftTabFromContainer: focusPrecedingRegionEntry,
      orientation: 'horizontal',
    })
    const setGateAndWebRef = useMergedRef(focusGate.hostRef, webArrowGroup.containerRef)
    const setPillNodeRef = useMergedRef(pillNodeRef, setGateAndWebRef)
    const setHostRef = useMergedRef(ref, setPillNodeRef)
    const subtitle = getPlayerSubtitle(audio, playlist)
    const rowLabel = subtitle ? `${audio.title || ''}, ${subtitle}` : audio.title || ''

    return (
      <View pointerEvents='box-none' style={[miniPillColumnStyle, { maxWidth: columnMaxWidth }]}>
        <MiniPillFocusProvider value={focusGate.getElementTarget}>
          <GestureDetector gesture={miniPan}>
            <GlassIsland
              ref={setHostRef}
              onPress={onPress}
              {...(focusGate.hostTarget ?? {})}
              isLight={isLight}
              showGlass={false}
              accessibilityLabel={rowLabel}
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
                onExpand={onPress}
                playlist={playlist}
                progress={progress}
                miniStyles={miniStyles}
                currentTheme={currentTheme}
                isWideLayout={isWideLayout}
                onAddToPlaylist={onAddToPlaylist}
              />
            </GlassIsland>
          </GestureDetector>
        </MiniPillFocusProvider>
      </View>
    )
  },
)
MiniPlayerView.displayName = 'MiniPlayerView'
