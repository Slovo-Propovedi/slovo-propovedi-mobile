import { screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import {
  PLAYLIST_COMPACT_COVER_SIZE,
  PLAYLIST_INLINE_COVER_BLOCK_HEIGHT,
} from './PlaylistInlineView.styles'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockUseFavoriteSermon = jest.fn()

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockUseFavoriteSermon(),
}))

const mockCoverProps: Array<{ style?: StyleProp<ViewStyle> }> = []

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View } = jest.requireActual('react-native')

  return {
    ...actual,
    CoverImage: (props: { style?: StyleProp<ViewStyle> }) => {
      mockCoverProps.push(props)

      return <View testID='compact-cover' />
    },
  }
})

jest.mock('shared/lib/list-navigation', () => {
  const actual = jest.requireActual('shared/lib/list-navigation')

  return {
    ...actual,
    useFocusTarget: (slot: string) =>
      slot === 'sheetList' ? 77 : slot === 'sheetMenu' ? 88 : undefined,
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const STYLES = createStyles(LightTheme)
const FAVORITE_LABEL = 'Добавить в избранное'
const ADD_TO_PLAYLIST_LABEL = 'Добавить в плейлист'

const renderRow = (artworkEnterStyle?: AnimatedStyle<ViewStyle>) =>
  renderWithProviders(
    <CompactPlaylistCoverRow
      audio={AUDIO}
      styles={STYLES}
      onAddToPlaylist={jest.fn()}
      artworkEnterStyle={artworkEnterStyle}
    />,
  )

const findCompactRow = () =>
  screen.root?.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return style?.flexDirection === 'row' && style?.marginBottom !== undefined
  })[0]

const findCoverSlot = () =>
  screen.root?.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return (
      style?.height === PLAYLIST_COMPACT_COVER_SIZE && style?.width === PLAYLIST_COMPACT_COVER_SIZE
    )
  })[0]

describe('<CompactPlaylistCoverRow>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCoverProps.length = 0
    mockUseFavoriteSermon.mockReturnValue({ isFavorite: false, toggleFavorite: jest.fn() })
  })

  test('paints the artwork inside its own slot when the queue rests', async () => {
    await renderRow()

    expect(mockCoverProps).toHaveLength(1)
  })

  test('keeps the cover mounted under the enter fade during the morph so the handoff never blanks', async () => {
    const artworkEnterStyle = { opacity: 0.4 } as unknown as AnimatedStyle<ViewStyle>

    await renderRow(artworkEnterStyle)

    expect(mockCoverProps).toHaveLength(1)
    const faded = screen.root?.queryAll(node => {
      const style = node.props.style

      return Array.isArray(style) && style.includes(artworkEnterStyle)
    })

    expect(faded?.length).toBeGreaterThan(0)
  })

  test('reserves the enlarged compact cover slot for the shared layer', async () => {
    await renderRow()

    const slot = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return (
        style?.height === PLAYLIST_COMPACT_COVER_SIZE &&
        style?.width === PLAYLIST_COMPACT_COVER_SIZE
      )
    })[0]

    expect(slot).toBeTruthy()
  })

  test('sizes the cover block to the band pin offset', async () => {
    await renderRow()

    const rowStyle = StyleSheet.flatten(findCompactRow()?.props.style)
    const coverStyle = StyleSheet.flatten(findCoverSlot()?.props.style)

    if (typeof rowStyle?.marginBottom !== 'number') throw new Error('row margin is not dp')
    if (typeof coverStyle?.height !== 'number') throw new Error('cover height is not dp')

    // The 80dp cover dominates both siblings (two 18dp marquee lines ≈ 44dp and
    // the 48dp favourite cluster), so the block is exactly cover + row margin.
    // That sum is the sticky pin offset, where the band's alpha ramp ends: if a
    // style or the constant drifts, this fails instead of the band mis-aligning
    // at runtime and letting a row peek through it.
    expect(coverStyle.height + rowStyle.marginBottom).toBe(PLAYLIST_INLINE_COVER_BLOCK_HEIGHT)
  })

  test('leaves the title/subtitle slot empty for the persistent title block', async () => {
    const { queryByText } = await renderRow()

    expect(queryByText(AUDIO.title)).toBeNull()
    expect(queryByText(PLAYLIST.title)).toBeNull()
  })

  test('reserves the flex title slot between the cover and the favorites', async () => {
    await renderRow()
    const slot = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.flex === 1 && style?.marginLeft !== undefined
    })[0]

    expect(slot).toBeTruthy()
  })

  test('renders the favorite and add-to-playlist buttons', async () => {
    const { getByLabelText } = await renderRow()

    expect(getByLabelText(FAVORITE_LABEL)).toBeTruthy()
    expect(getByLabelText(ADD_TO_PLAYLIST_LABEL)).toBeTruthy()
  })

  test('routes both sermon action buttons Down into the list container', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { getByLabelText } = await renderRow()

      expect(getByLabelText(FAVORITE_LABEL).props.nextFocusDown).toBe(77)
      expect(getByLabelText(ADD_TO_PLAYLIST_LABEL).props.nextFocusDown).toBe(77)
    } finally {
      restorePlatform.restore()
    }
  })

  test('leaves both sermon action buttons without a sheet menu Up route', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      const { getByLabelText } = await renderRow()

      // The queue header no longer hosts a sheet menu: no explicit Up target
      // is wired (the stale sheetMenu registration must not be picked up).
      expect(getByLabelText(FAVORITE_LABEL).props.nextFocusUp).toBeUndefined()
      expect(getByLabelText(ADD_TO_PLAYLIST_LABEL).props.nextFocusUp).toBeUndefined()
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the song-menu anchor out of the compact row (it lives in the actions row)', async () => {
    const { queryByLabelText } = await renderRow()

    expect(queryByLabelText('Меню плеера')).toBeNull()
  })
})
