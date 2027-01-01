import { type RefObject } from 'react'
import { type ViewInstance } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { TracksListItemContextMenu } from 'entities/track-list'
import { type AnchorRect } from 'shared/ui/menu'
import { PLAYER_MENU_GLYPH_INSET } from './playerMenuGlyphInset'
import { usePlayingSermonContextMenu } from './usePlayingSermonContextMenu'

/**
 * Context menu of the playing sermon rendered by the player menu anchor: binds
 * the row-menu layout (cache, history, share, details) to the current audio and
 * the TV remote MENU key.
 * @param props - Audio snapshot, anchor measurer, add-to-playlist handler and trigger ref.
 * @param props.audio - Currently playing sermon.
 * @param props.measureAnchor - Measures a trigger into a viewport anchor rect.
 * @param props.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param props.returnFocusRef - TV: menu trigger to refocus after close.
 * @returns The shared track-row context menu for the playing sermon.
 */
export const PlayingSermonContextMenu = ({
  audio,
  measureAnchor,
  onAddToPlaylist,
  returnFocusRef,
}: {
  audio: AudioPlayerData
  measureAnchor: (onMeasured: (rect: AnchorRect) => void) => void
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  returnFocusRef?: RefObject<null | ViewInstance>
}) => {
  const menu = usePlayingSermonContextMenu({ audio, measureAnchor, onAddToPlaylist })

  return (
    <TracksListItemContextMenu
      shareSermon={audio}
      anchor={menu.anchor}
      onClose={menu.closeMenu}
      isMenuOpen={menu.isMenuOpen}
      menuActions={menu.menuActions}
      returnFocusRef={returnFocusRef}
      isCached={menu.cacheState.isCached}
      onToggleCache={menu.handleToggleCache}
      visualState={menu.cacheState.visualState}
      anchorContentInset={PLAYER_MENU_GLYPH_INSET}
      isCacheDisabled={menu.cacheState.isCacheDisabled}
      isSermonCachingEnabled={menu.cacheState.isSermonCachingEnabled}
    />
  )
}
