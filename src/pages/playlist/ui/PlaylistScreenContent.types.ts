import { type StatusBarStyle } from 'expo-status-bar'
import { type ReactNode, type RefObject } from 'react'
import {
  type FlatList,
  type FocusEvent,
  type LayoutChangeEvent,
  type ListRenderItem,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { type TracksListData } from './usePlaylistNavigationOptions'
import { type PlaylistSearchScreenState } from './usePlaylistSearchScreen.types'

export interface PlaylistScreenContentProps {
  artwork: null | string | undefined
  blurhash?: null | string
  cacheStatus: PlaylistCacheStatus
  description?: string
  dialog: ReactNode
  imageHeight?: null | number
  imageWidth?: null | number
  /** Hides the hero action buttons row (the preacher page shows no hero buttons). */
  isHeroControlsHidden?: boolean
  isPlayAllDisabled: boolean
  /** Hides the summary footer block (preacher page) while keeping the pull-end reserve. */
  isSummaryFooterHidden?: boolean
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  listStyle: StyleProp<ViewStyle>
  modal: ReactNode
  onActionFocus?: (event: FocusEvent) => void
  onContainerFocus?: () => void
  onHeaderLayout: (event: LayoutChangeEvent) => void
  onPressPlayAll: () => void
  /** Opens the preacher page from a summary slider card. */
  onPressPreacher?: (artist: string) => void
  /** Opens the playlist preachers page from the summary slider title. */
  onPressPreachersTitle?: () => void
  onScrollToList: () => void
  palette: ArtworkPaletteResult
  renderItem: ListRenderItem<TracksListData[number]>
  search: PlaylistSearchScreenState
  statusBarStyle: StatusBarStyle
  theme: ThemeColors
  title: string
}
