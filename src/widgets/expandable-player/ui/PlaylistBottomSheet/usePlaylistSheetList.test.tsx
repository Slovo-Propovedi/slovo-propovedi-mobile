import { Fragment } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { DarkTheme } from 'shared/ui/theme'
import { createStyles } from './PlaylistBottomSheet.styles'
import { usePlaylistSheetList } from './usePlaylistSheetList'

const mockCoverProps: Array<{
  blurhash?: null | string
  imageHeight?: null | number
  imageWidth?: null | number
  uri?: null | string
}> = []

jest.mock('shared/ui/cover-image', () => {
  const React = jest.requireActual('react')
  const { View } = jest.requireActual('react-native')
  const CoverImage = (props: (typeof mockCoverProps)[number]) => {
    mockCoverProps.push(props)
    return React.createElement(View, { testID: 'cover-image' })
  }

  return { CoverImage }
})

jest.mock('entities/offline-cache', () => ({
  useTrackItemCache: () => ({
    isCached: false,
    isCacheDisabled: false,
    isDownloading: false,
    isQueued: false,
    isSermonCachingEnabled: true,
    progressValue: -1,
    toggleCache: jest.fn(),
    visualState: 'cloud',
  }),
}))

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
  useHistoryProgress: () => undefined,
  useHistorySermonIds: () => new Set<string>(),
}))

const PLAYLIST_ARTWORK = 'https://example.com/playlist.jpg'
const COVERED_SERMON: SermonData = {
  artist: 'Author',
  artwork: 'https://example.com/sermon.jpg',
  audioUrl: 'https://example.com/sermon.mp3',
  cover: {
    blurhash: 'sermon-blurhash',
    bottomColor: null,
    imageHeight: 1200,
    imageWidth: 800,
    primaryColor: null,
  },
  id: 'sermon-1',
  title: 'Sermon 1',
}
const PLAYLIST: PlaylistData = {
  artwork: PLAYLIST_ARTWORK,
  cover: null,
  id: 'playlist-1',
  sermons: [COVERED_SERMON],
  title: 'Playlist',
}
const STYLES = createStyles(DarkTheme)

const Probe = ({ playlist }: { playlist: PlaylistData }) => {
  const { renderItem, tracksListData } = usePlaylistSheetList({
    cacheTrigger: 0,
    isAudioPlaying: false,
    onPress: jest.fn(),
    onScroll: jest.fn(),
    playlist,
    progressMap: new Map(),
    settleTick: 0,
    sheetTop: 0,
    styles: STYLES,
  })

  return (
    <>
      {tracksListData.map((item, index) => (
        <Fragment key={item.id}>{renderItem({ index, item })}</Fragment>
      ))}
    </>
  )
}

describe('usePlaylistSheetList', () => {
  beforeEach(() => {
    mockCoverProps.length = 0
  })

  test('does not pair the playlist artwork with a sermon placeholder', async () => {
    await renderWithProviders(<Probe playlist={PLAYLIST} />)

    expect(mockCoverProps).toHaveLength(1)
    expect(mockCoverProps[0]).toMatchObject({ uri: PLAYLIST_ARTWORK })
    expect(mockCoverProps[0]?.blurhash).toBeUndefined()
    expect(mockCoverProps[0]?.imageWidth).toBeUndefined()
    expect(mockCoverProps[0]?.imageHeight).toBeUndefined()
  })
})
