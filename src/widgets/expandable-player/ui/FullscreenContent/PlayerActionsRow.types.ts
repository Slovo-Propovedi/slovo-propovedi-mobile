import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type AudioPlayerData } from 'entities/sermon'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { type createStyles } from '../ExpandablePlayer/styles'

export interface PlayerActionsRowProps {
  actionFocus?: { menu?: DpadFocusTarget; playlist?: DpadFocusTarget; repeat?: DpadFocusTarget }
  audio: AudioPlayerData
  /** Whether the current context is a real playlist (the playlist button acts on press). */
  canOpenPlaylist: boolean
  isCached?: boolean
  /** Whether the inline queue is open, turning the playlist button into back-to-cover. */
  isPlaylistOpen?: boolean
  /** Whether the row sits in the wide right-pinned cluster with tighter slot spacing. */
  isWideCluster?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onOpenPlaylist: () => void
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  /** Cover palette primary color; the active icon darkens it for contrast. */
  playlistCoverColor?: null | string
  /** Ref of the playlist toggle button (web focus handoff). */
  playlistToggleRef?: Ref<ViewInstance>
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}
