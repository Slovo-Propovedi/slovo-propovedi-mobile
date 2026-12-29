import { type ReactElement } from 'react'
import {
  type ColorValue,
  type FlatList,
  type ListRenderItem,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { type PreacherPressTarget } from 'shared/routing'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { type TracksListData } from './usePlaylistNavigationOptions'

export interface PlaylistTrackListProps {
  /** Downward pull translation shared with the hero. */
  contentPull: SharedValue<number>
  data: TracksListData
  /** Dominant playlist color painting the page; modulates the preachers tile tint. */
  dominantColor: string
  emptyMessage?: string
  /** Palette color for the empty message; defaults to the theme text. */
  emptyMessageColor?: ColorValue
  /** Measured title+description block above the rows; trims the TV focus viewport. */
  headerBlockHeight?: number
  headerElement: ReactElement
  /** Shows the inline footer spinner while the next list page loads. */
  isLoadingMore?: boolean
  /** Hides the summary footer block (preacher page) while keeping the pull-end reserve. */
  isSummaryFooterHidden?: boolean
  /** Called when the unentered list container gains D-pad focus. */
  onContainerFocus?: () => void
  /** Called when the list scrolls near its end (infinity-scroll pagination). */
  onEndReached?: () => void
  /** Opens the preacher page from a summary slider card. */
  onPressPreacher?: (target: PreacherPressTarget) => void
  /** Opens the playlist preachers page from the summary slider title. */
  onPressPreachersTitle?: () => void
  onScroll: ReturnType<typeof useAnimatedScrollHandler>
  /** Pull-to-reveal pan that must not be handed to the list while pulling. */
  pullGesture: GestureType
  renderItem: ListRenderItem<TracksListData[number]>
  /** Cover top reserve: the translation ceiling shared with the hero. */
  reserveHeight: number
  /** Palette separator color; falls back to the themed divider. */
  separatorColor: ColorValue
  /** Playlist-only right margin so the divider stops on the content gutter. */
  separatorRightInset?: number
  style: StyleProp<ViewStyle>
  /** Ready footer summary (count/duration/preachers); server or client computed. */
  summary: FooterSummary
  /** Palette text color for the summary line. */
  textColor: string
}

export type TrackList = FlatList<TracksListData[number]>
