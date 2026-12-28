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
import { type PreacherPressTarget } from 'shared/routing'
import { type ThemeColors } from 'shared/ui/theme'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { type TracksListData } from './usePlaylistNavigationOptions'
import { type PlaylistSearchScreenState } from './usePlaylistSearchScreen.types'

export interface PlaylistScreenContentProps {
  /** Playlist artwork URI. */
  artwork: null | string | undefined
  /** Playlist cover BlurHash shown while the artwork loads. */
  blurhash?: null | string
  /** Shared cache-status snapshot for the hero tracks. */
  cacheStatus: PlaylistCacheStatus
  /** Playlist description, if any. */
  description?: string
  /** Screen confirmation dialog element. */
  dialog: ReactNode
  /** Original cover height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  /** Hides the hero action buttons row (the preacher page shows no hero buttons). */
  isHeroControlsHidden?: boolean
  /** Shows the inline footer spinner while the next list page loads. */
  isLoadingMore?: boolean
  /** Whether there is no playable target. */
  isPlayAllDisabled: boolean
  /** Hides the summary footer block (preacher page) while keeping the pull-end reserve. */
  isSummaryFooterHidden?: boolean
  /** Ref to the track list for scroll-to-list. */
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  /** Track list container style. */
  listStyle: StyleProp<ViewStyle>
  /** Add-to-playlist modal element. */
  modal: ReactNode
  /** Reports a focused hero action for chrome scroll. */
  onActionFocus?: (event: FocusEvent) => void
  /** Scrolls the list into view when its container gains focus. */
  onContainerFocus?: () => void
  /** Called when the list scrolls near its end (infinity-scroll pagination). */
  onEndReached?: () => void
  /** Measures the header wrapper height. */
  onHeaderLayout: (event: LayoutChangeEvent) => void
  /** Starts the smart play-all target. */
  onPressPlayAll: () => void
  /** Opens the preacher page from a summary slider card. */
  onPressPreacher?: (target: PreacherPressTarget) => void
  /** Opens the playlist preachers page from the summary slider title. */
  onPressPreachersTitle?: () => void
  /** Scrolls the list past the header. */
  onScrollToList: () => void
  /** Artwork palette. */
  palette: ArtworkPaletteResult
  /** Track row renderer. */
  renderItem: ListRenderItem<TracksListData[number]>
  /** Filtered rows, header measurements and the in-flow pill. */
  search: PlaylistSearchScreenState
  /** Status-bar style for the palette background. */
  statusBarStyle: StatusBarStyle
  /** Ready footer summary (count/duration/preachers); server or client computed. */
  summary: FooterSummary
  /** Active theme fallback colors. */
  theme: ThemeColors
  /** Playlist title. */
  title: string
}
