import { type RefObject } from 'react'
import { type ViewInstance, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'

/** Props of the inline queue list. */
export interface PlaylistInlineListProps {
  currentAudioId?: string
  enterStyle?: AnimatedStyle<ViewStyle>
  headerBlockHeight?: number
  isCascadeOpen?: boolean
  isListSettled?: boolean
  isOpen?: boolean
  isQueueActive?: boolean
  isWide?: boolean
  listHeader?: React.ReactElement
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
  /** Ref of the inline queue container node (web focus handoff). */
  sheetContainerRef?: RefObject<null | ViewInstance>
  stickyHeader: React.ReactElement
}
