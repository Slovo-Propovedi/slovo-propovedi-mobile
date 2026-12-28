import { useSharedValue } from 'react-native-reanimated'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { ExpandStagingContext } from './expandStagingContext'
import { FullscreenBody } from './FullscreenBody'
import { type FullscreenContentProps } from './FullscreenContentProps'
import { FullscreenFocusTrap } from './FullscreenFocusScope'
import { FullscreenSheets } from './FullscreenSheets'
import { useExpandStagingValue } from './useExpandStageStyles'
import { useFullscreenCollapseStyles } from './useFullscreenCollapseStyles'
import { useFullscreenContentHandlers } from './useFullscreenContentHandlers'
import { useFullscreenHandlers } from './useFullscreenHandlers'
import { usePlayerKeyboardSeek } from './usePlayerKeyboardSeek'

export const FullscreenContent = ({
  focusChain,
  fullStyle,
  isExpanded,
  isExpandedSettled = false,
  isMorphing = false,
  morphProgress,
  onAddToPlaylist,
  onClose,
  progress,
  styles,
}: FullscreenContentProps) => {
  const { insets } = usePlayerViewport()
  const fallbackMorphProgress = useSharedValue(0)
  const queueMorphProgress = morphProgress ?? fallbackMorphProgress
  const { coverStyle, headerStyle } = useFullscreenCollapseStyles(progress, insets.top)
  const staging = useExpandStagingValue(progress, isExpandedSettled)
  const handlers = useFullscreenHandlers(isExpanded)
  const {
    audio,
    handleCollapse,
    playlist,
    setShowDetails,
    setShowPlaylist,
    setShowSoundSettings,
    showSoundSettings,
  } = handlers

  const {
    handleBackToCover,
    handleCloseSoundSettings,
    handleCollapsePress,
    handleOpenDetails,
    handleOpenSoundSettings,
  } = useFullscreenContentHandlers(
    handleCollapse,
    onClose,
    setShowDetails,
    setShowPlaylist,
    setShowSoundSettings,
  )

  usePlayerKeyboardSeek({
    collapsePlayer: handleCollapsePress,
    startSeek: handlers.startSeek,
    stopSeek: handlers.stopSeek,
    tapSeek: handlers.tapSeek,
    togglePlay: handlers.handleTogglePlay,
  })

  if (!audio || !playlist) return null

  return (
    <ExpandStagingContext.Provider value={staging}>
      <FullscreenFocusTrap>
        <FullscreenBody
          audio={audio}
          styles={styles}
          insets={insets}
          playlist={playlist}
          progress={progress}
          handlers={handlers}
          fullStyle={fullStyle}
          isExpanded={isExpanded}
          isMorphing={isMorphing}
          coverStyle={coverStyle}
          focusChain={focusChain}
          headerStyle={headerStyle}
          onCollapse={handleCollapsePress}
          onAddToPlaylist={onAddToPlaylist}
          onOpenDetails={handleOpenDetails}
          morphProgress={queueMorphProgress}
          onClosePlaylist={handleBackToCover}
          isExpandedSettled={isExpandedSettled}
          onOpenSoundSettings={handleOpenSoundSettings}
        />
        <FullscreenSheets
          showSoundSettings={showSoundSettings}
          closeSoundSettings={handleCloseSoundSettings}
        />
      </FullscreenFocusTrap>
    </ExpandStagingContext.Provider>
  )
}
