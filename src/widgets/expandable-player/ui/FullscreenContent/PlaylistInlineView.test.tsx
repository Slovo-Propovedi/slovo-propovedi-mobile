import { screen } from '@testing-library/react-native'
import { type ColorValue, StyleSheet, Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, LightTheme, PLAYER_ICON_ALPHA, useTheme, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { playerLateralGutter } from './playerLateralGutter'
import { PlaylistInlineList } from './PlaylistInlineList'
import { PlaylistInlineView } from './PlaylistInlineView'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('./CompactPlaylistCoverRow', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { CompactPlaylistCoverRow: () => <MockText>compact-cover-row</MockText> }
})

jest.mock('./PlaylistInlineList', () => {
  const { createElement, Fragment } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistInlineList: jest.fn(({ listHeader, playlist, stickyHeader }: PlaylistDataArgs) =>
      createElement(
        Fragment,
        null,
        listHeader,
        stickyHeader,
        createElement(MockText, null, `inline-list:${playlist.title}`),
      ),
    ),
  }
})

interface PlaylistDataArgs {
  listHeader?: React.ReactNode
  playlist: PlaylistData
  stickyHeader?: React.ReactNode
}

const COMPACT_ROW_TEXT = 'compact-cover-row'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const SERMONS: SermonData[] = [AUDIO]

const PLAYLIST: PlaylistData = {
  artwork: null,
  cover: { bottomColor: null, primaryColor: '#445566' },
  id: 'playlist-1',
  sermons: SERMONS,
  title: 'Плейлист',
}

const INSETS = { left: 0, right: 0, top: 0 }
const STYLES = createStyles(LightTheme)

const mockMenuProps: Array<{ iconColor?: ColorValue; playlist: PlaylistData }> = []

const MenuStub = ({ iconColor, playlist }: { iconColor?: ColorValue; playlist: PlaylistData }) => {
  mockMenuProps.push({ iconColor, playlist })

  return <Text>{`menu-stub ${playlist.title}`}</Text>
}

interface EnterPose {
  opacity: number
  transform: Array<{ translateY: number }>
}

const enterWorklets: Array<() => EnterPose> = []
const morphProgressRef: { current: null | SharedValue<number> } = { current: null }
const themeSurfaceRef: { current: null | string } = { current: null }

const ViewHarness = ({
  isMorphing,
  onProgress,
  onThemeSurface,
}: {
  isMorphing?: boolean
  onProgress: (progress: SharedValue<number>) => void
  onThemeSurface?: (surface: string) => void
}) => {
  const scrollY = useSharedValue(0)
  const morphProgress = useSharedValue(1)
  const { currentTheme } = useTheme()

  onThemeSurface?.(currentTheme.surface)
  onProgress(morphProgress)

  return (
    <PlaylistInlineView
      audio={AUDIO}
      blurhash={null}
      insets={INSETS}
      styles={STYLES}
      scrollY={scrollY}
      playlist={PLAYLIST}
      isMorphing={isMorphing}
      onAddToPlaylist={jest.fn()}
      morphProgress={morphProgress}
      playlistMenuComponent={MenuStub}
      backgroundColor={PLAYLIST.cover?.primaryColor ?? undefined}
    />
  )
}

const renderView = () =>
  renderWithProviders(
    <ViewHarness
      onProgress={progress => {
        morphProgressRef.current = progress
      }}
      onThemeSurface={surface => {
        themeSurfaceRef.current = surface
      }}
    />,
  )

describe('<PlaylistInlineView>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMenuProps.length = 0
    enterWorklets.length = 0
    morphProgressRef.current = null
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => EnterPose) =>
        enterWorklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('enters the header and the list from below with the morph progress', async () => {
    await renderView()

    const morphProgress = morphProgressRef.current
    const enterWorklet = enterWorklets[0]

    if (!morphProgress || !enterWorklet) throw new Error('enter pose was not registered')

    expect(enterWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })

    morphProgress.value = 0.85
    expect(enterWorklet()).toEqual({ opacity: 0.5, transform: [{ translateY: 12 }] })

    morphProgress.value = 0.7
    expect(enterWorklet()).toEqual({ opacity: 0, transform: [{ translateY: 24 }] })
  })

  test('renders the compact cover, the playlist header and the inline list', async () => {
    const { getByText } = await renderView()

    expect(getByText(COMPACT_ROW_TEXT)).toBeTruthy()
    expect(getByText(PLAYLIST.title)).toBeTruthy()
    expect(getByText('menu-stub Плейлист')).toBeTruthy()
    expect(getByText('inline-list:Плейлист')).toBeTruthy()
  })

  test('hands the injected playlist menu the player-white icon tint', async () => {
    await renderView()

    expect(mockMenuProps[0]?.iconColor).toBe(withAlpha(COLORS.white, PLAYER_ICON_ALPHA))
  })

  test('has no transport controls of its own (the pinned bottom block owns them)', async () => {
    const { queryByLabelText } = await renderView()

    expect(queryByLabelText('Повтор: выключен')).toBeNull()
    expect(queryByLabelText('Показать обложку')).toBeNull()
  })

  test('feeds the compact block and the playlist header to the list as header nodes', async () => {
    await renderView()

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps?.listHeader).toBeTruthy()
    expect(listProps?.stickyHeader).toBeTruthy()
  })

  test('drops the old scroll-compensation styles from the list contract', async () => {
    await renderView()

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).not.toHaveProperty('compactStyle')
    expect(listProps).not.toHaveProperty('overlayStyle')
    expect(listProps).not.toHaveProperty('compactRowHeight')
    expect(listProps).not.toHaveProperty('isCompactRowHidden')
  })

  test('paints the pinned playlist header with the player surface, not black', async () => {
    const { getByText } = await renderView()

    const headerRow = getByText(PLAYLIST.title).parent
    const stickyShell = headerRow?.parent
    const background = StyleSheet.flatten(stickyShell?.props.style)?.backgroundColor

    // Opaque so rows cannot show through, and the themed player surface so the
    // pinned band matches the surrounding fullscreen backdrop instead of a black
    // rectangle.
    expect(background).toBe(themeSurfaceRef.current)
    expect(background).not.toBe('#000')
  })

  test('wraps the list in one panel-edge clip with no padded translating block', async () => {
    const { getByText } = await renderView()

    const list = getByText('inline-list:Плейлист')
    const clip = list?.parent

    expect(StyleSheet.flatten(clip?.props.style)).toEqual(
      expect.objectContaining({ flex: 1, overflow: 'hidden' }),
    )
    // The padded root sits above the clip; the clip edge is the panel edge.
    expect(StyleSheet.flatten(clip?.props.style).paddingTop).toBeUndefined()
    expect(StyleSheet.flatten(clip?.parent?.props.style).paddingTop).toBeGreaterThan(0)
  })

  test('pads the queue with the shared lateral gutter', async () => {
    await renderView()
    const gutter = playerLateralGutter(INSETS)

    const root = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.paddingLeft === gutter.left && style?.paddingRight === gutter.right
    })[0]

    expect(root).toBeTruthy()
  })

  test('aligns the playlist header to the gutter instead of its own inset', async () => {
    await renderView()

    const headerRow = screen.getByText(PLAYLIST.title).parent

    expect(StyleSheet.flatten(headerRow?.props.style)?.paddingRight).toBeUndefined()
  })

  test('gates the list auto-scroll on the morph settling', async () => {
    await renderWithProviders(<ViewHarness isMorphing onProgress={() => {}} />)

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).toEqual(expect.objectContaining({ isListSettled: false }))
  })

  test('marks the list settled once the morph is over', async () => {
    await renderWithProviders(<ViewHarness isMorphing={false} onProgress={() => {}} />)

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).toEqual(expect.objectContaining({ isListSettled: true }))
  })
})
