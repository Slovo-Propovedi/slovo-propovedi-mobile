import { useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { type PlaybackRate, usePlaybackRate } from 'entities/player'
import { reportError } from 'shared/model/error-dialog'
import { playerMenuViewAtom } from '../../model/playerMenuViewAtom'
import { type PlayerMenuProps } from './PlayerMenu.types'
import { PlayerMenuContent } from './PlayerMenuContent'
import { PlayerMenuItems } from './PlayerMenuItems'
import { PlayerMenuSheet } from './PlayerMenuSheet'
import { PlayerSpeedMenu } from './PlayerSpeedMenu'

export const PlayerMenu = ({
  anchor,
  anchorContentInset = 0,
  canRemoveFromPlaylist,
  isCached,
  isFavorite,
  onAddToPlaylist,
  onClose,
  onOpenSoundSettings,
  onRequestRemoveFromPlaylist,
  onShare,
  onShowDetails,
  onToggleCache,
  onToggleFavorite,
  variant = 'sheet',
  visible = true,
  visualState,
}: PlayerMenuProps) => {
  const { rate, setPlaybackRate } = usePlaybackRate()
  const [view, setView] = useAtom(playerMenuViewAtom)

  // The menu view lives in a shared atom so the tour can open the speed page.
  // Reset it on unmount (anchored portal) and when the sheet opens.
  useEffect(
    () => () => {
      setView('main')
    },
    [setView],
  )

  useEffect(() => {
    if (variant === 'sheet' && !visible) return
    setView('main')
  }, [setView, variant, visible])

  // Every simple menu action closes the popover right after it runs; the share
  // modal and the sheets live outside the menu, so they must open after the close.
  const closeAfter = (action: () => void) => () => {
    action()
    onClose()
  }

  const handleRemoveFromPlaylistPress = () => {
    onRequestRemoveFromPlaylist?.()
    onClose()
  }

  const handleSpeedSelect = (selectedRate: PlaybackRate) => {
    void setPlaybackRate(selectedRate).catch(reportError)
    onClose()
  }

  const content =
    view === 'main' ? (
      <PlayerMenuItems
        rate={rate}
        onClose={onClose}
        onShare={onShare}
        isCached={isCached}
        isFavorite={isFavorite}
        visualState={visualState}
        onAddToPlaylist={onAddToPlaylist}
        onToggleFavorite={onToggleFavorite}
        onShowSpeed={() => setView('speed')}
        onDetails={closeAfter(onShowDetails)}
        onToggleCache={closeAfter(onToggleCache)}
        onOpenSoundSettings={closeAfter(onOpenSoundSettings)}
        onRemoveFromPlaylist={canRemoveFromPlaylist ? handleRemoveFromPlaylistPress : undefined}
      />
    ) : (
      <PlayerSpeedMenu
        currentRate={rate}
        onSelect={handleSpeedSelect}
        onBack={() => setView('main')}
      />
    )

  if (variant === 'anchored') return <PlayerMenuContent>{content}</PlayerMenuContent>

  return (
    <PlayerMenuSheet
      anchor={anchor}
      onClose={onClose}
      visible={visible}
      anchorContentInset={anchorContentInset}
    >
      {content}
    </PlayerMenuSheet>
  )
}
