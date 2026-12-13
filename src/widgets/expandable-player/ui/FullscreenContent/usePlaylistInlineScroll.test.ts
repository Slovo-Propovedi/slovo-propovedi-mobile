import { act } from '@testing-library/react-native'
import { type FlatList } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineView.styles'
import { type QueueItem } from './playlistQueueData'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

// The current row only has to clear the pinned band: the band hard-clips rows
// with its opaque backdrop copy, so the row lands fully visible below it.
const CURRENT_ROW_VIEW_OFFSET = PLAYLIST_INLINE_STICKY_BAND_HEIGHT

const mockScrollToIndex = jest.fn()
const mockScrollToOffset = jest.fn()

const makeSermon = (id: string): SermonData => ({
  artist: 'Author',
  artwork: null,
  audioUrl: `https://example.com/${id}.mp3`,
  id,
  title: `Sermon ${id}`,
})

const makePlaylist = (count: number): PlaylistData => ({
  artwork: null,
  id: 'playlist-1',
  sermons: Array.from({ length: count }, (_, index) => makeSermon(`s${index}`)),
  title: 'Плейлист',
})

const makeListRef = () =>
  ({
    current: {
      scrollToIndex: mockScrollToIndex,
      scrollToOffset: mockScrollToOffset,
    },
  }) as unknown as React.RefObject<FlatList<QueueItem> | null>

const renderScroll = (currentAudioId: string | undefined, playlist: PlaylistData) =>
  renderHookWithProviders(() =>
    usePlaylistInlineScroll({ currentAudioId, listRef: makeListRef(), playlist }),
  )

// The nudge is a chained double requestAnimationFrame: the first frame only
// schedules the second, which runs the actual scroll.
const fireNudge = async () => {
  await act(async () => {
    jest.advanceTimersByTime(0)
  })
  await act(async () => {
    jest.advanceTimersByTime(1)
  })
}

describe('usePlaylistInlineScroll', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
  })

  afterEach(() => {
    jest.clearAllTimers()
    jest.useRealTimers()
  })

  test('scrolls to the current track once the list mounts far down the queue', async () => {
    const { result } = await renderScroll('s10', makePlaylist(12))

    await act(async () => {
      result.current.scrollToCurrent()
    })
    await fireNudge()

    expect(mockScrollToIndex).toHaveBeenCalledTimes(1)
    // Data index includes the leading sticky header cell; the offset lands the
    // row at the pinned band's bottom edge, fully visible.
    expect(mockScrollToIndex).toHaveBeenCalledWith({
      animated: false,
      index: 11,
      viewOffset: CURRENT_ROW_VIEW_OFFSET,
      viewPosition: 0,
    })
  })

  test('skips the correction when the current track is near the top', async () => {
    const { result } = await renderScroll('s2', makePlaylist(12))

    await act(async () => {
      result.current.scrollToCurrent()
    })
    await fireNudge()

    expect(mockScrollToIndex).not.toHaveBeenCalled()
  })

  test('skips the correction when the current track is not in the playlist', async () => {
    const { result } = await renderScroll('missing', makePlaylist(12))

    await act(async () => {
      result.current.scrollToCurrent()
    })
    await fireNudge()

    expect(mockScrollToIndex).not.toHaveBeenCalled()
  })

  test('scrolls only once per mount', async () => {
    const { result } = await renderScroll('s10', makePlaylist(12))

    await act(async () => {
      result.current.scrollToCurrent()
    })
    await fireNudge()
    await act(async () => {
      result.current.scrollToCurrent()
    })
    await fireNudge()

    expect(mockScrollToIndex).toHaveBeenCalledTimes(1)
  })

  test('falls back to scrollToOffset and retries scrollToIndex on failure', async () => {
    const { result } = await renderScroll('s10', makePlaylist(12))

    await act(async () => {
      result.current.handleScrollToIndexFailed({ averageItemLength: 74, index: 10 })
    })

    expect(mockScrollToOffset).toHaveBeenCalledWith({ animated: false, offset: 740 })

    await act(async () => {
      jest.advanceTimersByTime(100)
    })

    expect(mockScrollToIndex).toHaveBeenCalledWith({
      animated: false,
      index: 11,
      viewOffset: CURRENT_ROW_VIEW_OFFSET,
      viewPosition: 0,
    })
  })

  test('does not fight the user while they drag the list', async () => {
    const { result } = await renderScroll('s10', makePlaylist(12))

    await act(async () => {
      result.current.handleDragStart()
      result.current.handleScrollToIndexFailed({ averageItemLength: 74, index: 10 })
    })

    expect(mockScrollToOffset).not.toHaveBeenCalled()
  })

  test('reports the offset as user-owned while a drag or fling is in progress', async () => {
    const { result } = await renderScroll('s10', makePlaylist(12))

    expect(result.current.isUserScrolling()).toBe(false)

    await act(async () => {
      result.current.handleDragStart()
    })
    expect(result.current.isUserScrolling()).toBe(true)

    await act(async () => {
      result.current.handleDragEnd()
    })
    expect(result.current.isUserScrolling()).toBe(false)

    await act(async () => {
      result.current.handleMomentumStart()
    })
    expect(result.current.isUserScrolling()).toBe(true)

    await act(async () => {
      result.current.handleMomentumEnd()
    })
    expect(result.current.isUserScrolling()).toBe(false)
  })

  test('cancels a pending nudge on unmount', async () => {
    const { result, unmount } = await renderScroll('s10', makePlaylist(12))

    await act(async () => {
      result.current.scrollToCurrent()
    })
    await unmount()
    await fireNudge()

    expect(mockScrollToIndex).not.toHaveBeenCalled()
  })
})
