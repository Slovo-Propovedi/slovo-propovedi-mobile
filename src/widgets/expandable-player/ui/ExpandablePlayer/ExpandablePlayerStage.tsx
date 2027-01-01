import { useRef } from 'react'
import { type StyleProp } from 'react-native'
import { useExpandablePillFocusGate } from '../../lib/useExpandablePillFocusGate'
import { type UseExpandAnimationResult } from '../../model/useExpandAnimation.types'
import { CollapsedMiniPlayer } from './CollapsedMiniPlayer'
import { ContainerView } from './ContainerView'
import { type NonGeometricStyle } from './ContainerViewProps'
import { MiniPillFocusProvider, MiniPillMemberRootProvider } from './miniPillFocusContext'
import { PlayerBackdrop } from './PlayerBackdrop'
import { type createStyles } from './styles'
import { type UseExpandablePlayerGestureResult } from './useExpandablePlayerGesture'
import { type ExpandablePlayerState } from './useExpandablePlayerState'

/**
 * Player layers below the recoverable scope: backdrop, collapsed pill and the
 * transformed container, sharing one mini-pill D-pad gate between the pill
 * controls and the persistent transport.
 * @param root0 - Scene props.
 * @param root0.animation - Expand animation result.
 * @param root0.gesture - Player gesture bundle.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.state - Expandable player state.
 * @param root0.style - Consumer non-geometric style forwarded to the container.
 * @param root0.styles - Player style sheet.
 */
export const ExpandablePlayerStage = ({
  animation,
  gesture,
  onAddToPlaylist,
  state,
  style,
  styles,
}: {
  animation: UseExpandAnimationResult
  gesture: UseExpandablePlayerGestureResult
  onAddToPlaylist: (sermon: Parameters<typeof ContainerView>[0]['audio']) => void
  state: ExpandablePlayerState
  style?: StyleProp<NonGeometricStyle>
  styles: ReturnType<typeof createStyles>
}) => {
  const { audio, currentTheme, expanded, isBarCollapsed, isLight, playlist, tabBarHeight } = state
  const focusGate = useExpandablePillFocusGate(expanded || state.isPillTucked)
  const memberRootRef = useRef<unknown>(null)
  if (!audio) return null

  return (
    <>
      <PlayerBackdrop
        style={styles.backdrop}
        screenWidth={animation.screenWidth}
        screenHeight={animation.screenHeight}
        backdropStyle={animation.backdropStyle}
      />
      <MiniPillFocusProvider value={focusGate.getElementTarget}>
        <MiniPillMemberRootProvider value={memberRootRef}>
          <CollapsedMiniPlayer
            audio={audio}
            isLight={isLight}
            playlist={playlist}
            focusGate={focusGate}
            isExpanded={expanded}
            miniPan={gesture.miniPan}
            currentTheme={currentTheme}
            tabBarHeight={tabBarHeight}
            progress={animation.progress}
            barCollapsed={isBarCollapsed}
            onPress={gesture.handleMiniTap}
            onAddToPlaylist={onAddToPlaylist}
            miniBarStyle={animation.miniBarStyle}
            miniBarRestingStyle={animation.miniBarRestingStyle}
          />
          <ContainerView
            {...gesture.containerProps}
            audio={audio}
            style={style}
            styles={styles}
            expanded={expanded}
            playlist={playlist}
            currentTheme={currentTheme}
            tabBarHeight={tabBarHeight}
            progress={animation.progress}
            fullStyle={animation.fullStyle}
            onAddToPlaylist={onAddToPlaylist}
            screenWidth={animation.screenWidth}
            containerStyle={animation.containerStyle}
            fullScreenHeight={animation.fullScreenHeight}
            isExpandedSettled={animation.settledExpanded}
            settledExpandedSv={animation.settledExpandedSv}
            expandedGlassStyle={animation.expandedGlassStyle}
            collapsedGlassStyle={animation.collapsedGlassStyle}
            sheetVisibilityStyle={animation.sheetVisibilityStyle}
            restingTransformStyle={animation.restingTransformStyle}
          />
        </MiniPillMemberRootProvider>
      </MiniPillFocusProvider>
    </>
  )
}
