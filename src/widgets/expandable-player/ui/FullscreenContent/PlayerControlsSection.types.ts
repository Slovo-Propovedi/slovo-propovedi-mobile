import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'

export interface PlayerControlsSectionProps {
  audio: AudioPlayerData
  duration: number
  /** Strict D-pad focus chain of the bottom controls (TV only). */
  focusChain?: FullscreenControlsFocus
  insets: { left: number; right: number }
  isCached: boolean
  /** Inline queue mode: the track row moves to the compact queue header. */
  listMode?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onOpenPlaylist: () => void
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  playlist: PlaylistData
  /** Ref of the playlist toggle button (web focus handoff). */
  playlistToggleRef?: Ref<ViewInstance>
  position: number
  /** Expand/collapse progress driving the section's vertical compensation. */
  progress: SharedValue<number>
  seekTo: (position: number) => void
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  showTrackInfo?: boolean
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  tapSeek: (direction: 'backward' | 'forward') => void
  trackInfoProgress: SharedValue<number>
  trackInfoTravelY: SharedValue<number>
  visualState: TrackCacheVisualState
}
