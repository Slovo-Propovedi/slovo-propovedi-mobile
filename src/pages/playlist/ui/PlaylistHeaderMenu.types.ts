import { type ReactNode } from 'react'
import { type ColorValue } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { type TrackToCache } from '../lib/PlaylistOfflineService'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'

export interface PlaylistHeaderMenuProps {
  /**
   * Screen-reader name of the trigger: callers that show a second menu button
   *  on the same screen (the player sheet) pass a contextual label.
   */
  accessibilityLabel?: string
  /**
   * Extra trigger rendered between the edit button and the menu trigger. The
   * playlist screen uses it for the direct share button.
   */
  beforeMenu?: ReactNode
  /** Shared cache-status snapshot for the menu tracks (one sweep per screen). */
  cacheStatus: PlaylistCacheStatus
  iconColor?: ColorValue
  /** Render the edit affordance for local playlists (playlist screen header only). */
  isEditEnabled?: boolean
  /**
   * TV: D-pad focus target of the menu trigger when the menu sits inside the
   * fullscreen player's playlist sheet chain.
   */
  menuDpadFocus?: DpadFocusTarget
  /**
   * Route-scoped TV MENU fallback: while the playlist page is the active route
   * and no sermon row owns the MENU key, the remote MENU opens this menu.
   */
  menuKeyFallback?: boolean
  /**
   * Opens the batch add-to-playlist modal. Passed only by the playlist screen, so
   * the «Добавить все проповеди в плейлист» row appears there (and only when the
   * playlist has sermons) but never in the player sheet.
   */
  onAddAllToPlaylist?: (playlist: PlaylistData) => void
  /** Optional onboarding target id for the menu trigger (playlist screen header only). */
  onboardingTargetId?: string
  playlist: PlaylistData
  playlistTitle: string
  tracksData: TrackToCache[]
}
