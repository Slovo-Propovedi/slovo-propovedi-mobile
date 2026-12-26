import { useOrientationInsets } from 'shared/ui/layout'
import { ExpandStagingContext } from './expandStagingContext'
import { FullscreenBody } from './FullscreenBody'
import { type FullscreenContentProps } from './FullscreenContentProps'
import { FullscreenFocusScope } from './FullscreenFocusScope'
import { FullscreenSheets } from './FullscreenSheets'
import { useExpandStagingValue } from './useExpandStageStyles'
import { useFullscreenCollapseStyles } from './useFullscreenCollapseStyles'
import { useFullscreenContentHandlers } from './useFullscreenContentHandlers'
import { useFullscreenHandlers } from './useFullscreenHandlers'
import { usePlayerKeyboardSeek } from './usePlayerKeyboardSeek'

export const FullscreenContent = ({
  fullStyle,
  isExpanded,
  isExpandedSettled = false,
  onAddToPlaylist,
  onClose,
  progress,
  styles,
}: FullscreenContentProps) => {
  const insets = useOrientationInsets()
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

  const hasOpenOverlay =
    handlers.showDetails || handlers.showMenu || handlers.showPlaylist || handlers.showSoundSettings

  return (
    <ExpandStagingContext.Provider value={staging}>
      <FullscreenFocusScope isExpanded={isExpanded} hasOpenOverlay={hasOpenOverlay}>
        <FullscreenBody
          audio={audio}
          styles={styles}
          insets={insets}
          playlist={playlist}
          progress={progress}
          handlers={handlers}
          fullStyle={fullStyle}
          isExpanded={isExpanded}
          coverStyle={coverStyle}
          headerStyle={headerStyle}
          onCollapse={handleCollapsePress}
          onAddToPlaylist={onAddToPlaylist}
          onOpenDetails={handleOpenDetails}
          onClosePlaylist={handleBackToCover}
          onOpenSoundSettings={handleOpenSoundSettings}
        />
        <FullscreenSheets
          showSoundSettings={showSoundSettings}
          closeSoundSettings={handleCloseSoundSettings}
        />
      </FullscreenFocusScope>
    </ExpandStagingContext.Provider>
  )
}
