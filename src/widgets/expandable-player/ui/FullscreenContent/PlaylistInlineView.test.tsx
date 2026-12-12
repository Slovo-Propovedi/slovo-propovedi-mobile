import { act, screen } from '@testing-library/react-native'
import { type ColorValue, StyleSheet, Text, type ViewStyle } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type AnimatedStyle, type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, LightTheme, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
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
  const { createElement } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistInlineList: jest.fn(({ playlist }: { playlist: PlaylistData }) =>
      createElement(MockText, null, `inline-list:${playlist.title}`),
    ),
  }
})

const COMPACT_TRANSLATE = -20
const COMPACT_ROW_HEIGHT = 80
const COMPACT_ROW_TEXT = 'compact-cover-row'
const OVERLAY_TRANSLATE = -COMPACT_ROW_HEIGHT

const COMPACT_STYLE = {
  transform: [{ translateY: COMPACT_TRANSLATE }],
} as unknown as AnimatedStyle<ViewStyle>
const OVERLAY_STYLE = {
  transform: [{ translateY: OVERLAY_TRANSLATE }],
} as unknown as AnimatedStyle<ViewStyle>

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

const ViewHarness = ({
  isMorphing,
  onHeightChange = jest.fn(),
  onProgress,
}: {
  isMorphing?: boolean
  onHeightChange?: (height: number) => void
  onProgress: (progress: SharedValue<number>) => void
}) => {
  const scrollY = useSharedValue(0)
  const morphProgress = useSharedValue(1)

  onProgress(morphProgress)

  return (
    <PlaylistInlineView
      audio={AUDIO}
      insets={INSETS}
      styles={STYLES}
      scrollY={scrollY}
      isCompactRowHidden
      playlist={PLAYLIST}
      isMorphing={isMorphing}
      onAddToPlaylist={jest.fn()}
      compactStyle={COMPACT_STYLE}
      overlayStyle={OVERLAY_STYLE}
      morphProgress={morphProgress}
      playlistMenuComponent={MenuStub}
      compactRowHeight={COMPACT_ROW_HEIGHT}
      onCompactRowHeightChange={onHeightChange}
    />
  )
}

const renderView = (onHeightChange?: (height: number) => void) =>
  renderWithProviders(
    <ViewHarness
      onHeightChange={onHeightChange}
      onProgress={progress => {
        morphProgressRef.current = progress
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

  test('renders the compact cover row, the playlist header and the inline list', async () => {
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

  test('slides the compact row by the scroll offset while the header block rides up in flow', async () => {
    const { getByText } = await renderView()

    const compactRow = getByText(COMPACT_ROW_TEXT).parent
    const headerRow = getByText(PLAYLIST.title).parent
    const translatingBlock = headerRow?.parent

    expect(StyleSheet.flatten(compactRow?.props.style)).toEqual(
      expect.objectContaining({ transform: [{ translateY: COMPACT_TRANSLATE }] }),
    )
    expect(StyleSheet.flatten(compactRow?.props.style)).not.toHaveProperty('opacity')
    // Flow, not an absolute overlay: the block stacks under the compact row.
    expect(StyleSheet.flatten(translatingBlock?.props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        transform: [{ translateY: OVERLAY_TRANSLATE }],
      }),
    )
    expect(StyleSheet.flatten(translatingBlock?.props.style).position).not.toBe('absolute')
    expect(StyleSheet.flatten(headerRow?.props.style)).not.toHaveProperty('opacity')
  })

  test('wraps the row and the block in one clip at the panel edge', async () => {
    const { getByText } = await renderView()

    const compactRow = getByText(COMPACT_ROW_TEXT).parent
    const translatingBlock = getByText(PLAYLIST.title).parent?.parent
    const clip = compactRow?.parent
    const root = clip?.parent

    expect(StyleSheet.flatten(clip?.props.style)).toEqual(
      expect.objectContaining({ flex: 1, overflow: 'hidden' }),
    )
    // The padded root stays above the clip; the clip edge is the panel edge.
    expect(StyleSheet.flatten(clip?.props.style).paddingTop).toBeUndefined()
    expect(StyleSheet.flatten(root?.props.style).paddingTop).toBeGreaterThan(0)
    expect(translatingBlock?.parent).toBe(clip)
    expect(StyleSheet.flatten(compactRow?.props.style)).not.toHaveProperty('opacity')
  })

  test('drops the reserved top-block padding from the list content', async () => {
    await renderView()

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).toBeDefined()
    expect(listProps).not.toHaveProperty('headerBlockHeight')
  })

  test('gates touches on the compact row only, keeping the header interactive', async () => {
    const { getByText } = await renderView()

    const compactRow = getByText(COMPACT_ROW_TEXT).parent
    const translatingBlock = getByText(PLAYLIST.title).parent?.parent

    expect(compactRow?.props.pointerEvents).toBe('none')
    expect(translatingBlock?.props.pointerEvents).toBe('box-none')
  })

  test('measures the compact row and reports its height to the motion owner', async () => {
    const onHeightChange = jest.fn()
    const { getByText } = await renderView(onHeightChange)
    const compactRow = getByText(COMPACT_ROW_TEXT).parent
    if (!compactRow) throw new Error('compact row was not rendered')

    await act(async () => {
      compactRow.props.onLayout({
        nativeEvent: { layout: { height: COMPACT_ROW_HEIGHT } },
      })
    })

    expect(onHeightChange).toHaveBeenCalledWith(COMPACT_ROW_HEIGHT)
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
