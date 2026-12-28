import { type ReactElement } from 'react'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, type useAnimatedScrollHandler } from 'react-native-reanimated'
import { type SermonData } from 'entities/sermon'
import { type TracksListData } from './usePlaylistNavigationOptions'

export interface PlaylistSearchScreenState {
  /** Unfiltered sermons of the playlist, in track-list order. */
  allSermons: SermonData[]
  /** Full playlist rows: what the hero's offline button and menus cache. */
  allTracksData: TracksListData
  /** Downward header translation driven by the pull gesture. */
  contentPull: SharedValue<number>
  emptyMessage?: string
  headerImageHeight: number
  /** Pan over the scrolling list that starts the pull-to-reveal at the top. */
  pullGesture: GestureType
  /** Cropped cover top reserve: the full pill occupied height. */
  reserveHeight: number
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  /** In-flow pill, rendered above the hero inside the list header. */
  searchItem: ReactElement
  /** Rows the track list shows: filtered by the pill's query. */
  tracksListData: TracksListData
}
