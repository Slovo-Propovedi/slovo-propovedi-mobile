import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, INDENTS, LightTheme, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { WIDE_QUEUE_FADE_HEIGHT } from '../../lib/wideQueueFade'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { isQueueListWarmedAtom } from '../../model/queueListWarmed'
import { queuePagerPageAtom } from '../../model/queuePagerState'
import { BlurhashBackground } from '../ExpandablePlayer/BlurhashBackground'
import { playerLateralGutter } from './playerLateralGutter'
import { PlaylistInlineList } from './PlaylistInlineList'
import { PlaylistInlineView } from './PlaylistInlineView'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockMarkListFocusExcluded = jest.fn()

jest.mock('shared/lib/list-navigation', () => ({
  ...jest.requireActual('shared/lib/list-navigation'),
  markListFocusExcluded: (node: unknown) => mockMarkListFocusExcluded(node),
}))

jest.mock('../ExpandablePlayer/BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

jest.mock('./CompactPlaylistCoverRow', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { CompactPlaylistCoverRow: () => <MockText>compact-cover-row</MockText> }
})

jest.mock('./PlaylistHistoryView', () => ({ PlaylistHistoryView: jest.fn(() => null) }))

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
const COVER_BLOCK_TEST_ID = 'playlist-inline-cover-block'
const FADE_GRADIENT_TEST_ID = 'panel-edge-fade-gradient'
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'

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

const CONTINUATION_TITLE = 'Продолжение'
const CONTINUATION_SUBTITLE = `Из: ${PLAYLIST.title}`

const INSETS = { left: 0, right: 0, top: 0 }

interface EnterPose {
  opacity: number
  transform: Array<{ translateY: number }>
}

const enterWorklets: Array<() => EnterPose> = []
const morphProgressRef: { current: null | SharedValue<number> } = { current: null }

// Light-theme harness: the pinned band keeps theme text tokens and paints no
// surface fill, so its title must stay readable on the player backdrop.
const LIGHT_THEME_VALUE = {
  currentTheme: LightTheme,
  isLight: true,
  themeMode: 'light',
} as const

interface ViewHarnessProps {
  insets?: { left: number; right: number; top: number }
  isMorphing?: boolean
  isOpen?: boolean
  isWide?: boolean
  onProgress: (progress: SharedValue<number>) => void
}

const ViewHarness = ({
  insets = INSETS,
  isMorphing,
  isOpen = true,
  isWide = false,
  onProgress,
}: ViewHarnessProps) => {
  const scrollY = useSharedValue(0)
  const morphProgress = useSharedValue(1)

  onProgress(morphProgress)

  return (
    <ThemeContext.Provider value={LIGHT_THEME_VALUE}>
      <PlaylistInlineView
        audio={AUDIO}
        insets={insets}
        isOpen={isOpen}
        isWide={isWide}
        scrollY={scrollY}
        blurhash={BLURHASH}
        playlist={PLAYLIST}
        isMorphing={isMorphing}
        onAddToPlaylist={jest.fn()}
        morphProgress={morphProgress}
      />
    </ThemeContext.Provider>
  )
}

const renderView = (props: Partial<Omit<ViewHarnessProps, 'onProgress'>> = {}) =>
  renderWithProviders(
    <ViewHarness
      {...props}
      onProgress={progress => {
        morphProgressRef.current = progress
      }}
    />,
  )

describe('<PlaylistInlineView>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMarkListFocusExcluded.mockClear()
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

    morphProgress.value = 0.7
    expect(enterWorklet().opacity).toBeCloseTo(0.5, 10)
    expect(enterWorklet().transform[0].translateY).toBeCloseTo(12, 10)

    morphProgress.value = 0.4
    expect(enterWorklet()).toEqual({ opacity: 0, transform: [{ translateY: 24 }] })
  })

  test('renders the compact cover, the continuation header and the inline list', async () => {
    const { getByText } = await renderView()

    expect(getByText(COMPACT_ROW_TEXT)).toBeTruthy()
    expect(getByText(CONTINUATION_TITLE)).toBeTruthy()
    expect(getByText(CONTINUATION_SUBTITLE)).toBeTruthy()
    expect(getByText('inline-list:Плейлист')).toBeTruthy()
  })

  test('renders no playlist menu trigger in the pinned header', async () => {
    const { queryByRole } = await renderView()

    expect(queryByRole('button')).toBeNull()
  })

  test('has no transport controls of its own (the pinned bottom block owns them)', async () => {
    const { queryByLabelText } = await renderView()

    expect(queryByLabelText('Повтор: выключен')).toBeNull()
    expect(queryByLabelText('Показать обложку')).toBeNull()
  })

  test('threads the morph progress into the pinned band copy', async () => {
    await renderView()
    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]
    const stickyHeader = listProps?.stickyHeader as
      { props?: { morphProgress?: unknown } } | undefined

    expect(stickyHeader?.props?.morphProgress).toBe(morphProgressRef.current)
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

  test('passes the cold cascade to the first queue open, then immediate mode after it settles', async () => {
    const ctx = createCtx()
    isQueueListWarmedAtom(ctx, false)
    const progress = (p: SharedValue<number>) => {
      morphProgressRef.current = p
    }
    const render = (isMorphing: boolean) =>
      renderWithProviders(<ViewHarness onProgress={progress} isMorphing={isMorphing} />, { ctx })
    const latestListProps = () => jest.mocked(PlaylistInlineList).mock.calls.at(-1)?.[0]

    const first = await render(true)
    expect(latestListProps()?.isCascadeOpen).toBe(true)
    expect(ctx.get(isQueueListWarmedAtom)).toBe(false)

    await first.rerender(<ViewHarness isMorphing={false} onProgress={progress} />)
    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
    expect(latestListProps()?.isCascadeOpen).toBe(true)

    await first.unmount()
    await render(false)
    expect(latestListProps()?.isCascadeOpen).toBe(false)
  })

  test('opens the history page and hands focus to the return-to-queue control', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderView()
      const ctx = getSharedTestCtx()

      await act(async () => {
        fireEvent.press(screen.getByLabelText('Открыть историю прослушивания'))
      })

      expect(ctx.get(queuePagerPageAtom)).toBe('history')
      expect(ctx.get(playerFocusRequestAtom)).toBe('backToQueue')
    } finally {
      restorePlatform.restore()
    }
  })

  test('leaves the pinned playlist header without any background fill', async () => {
    const { getByText } = await renderView()

    const headerRow = getByText(CONTINUATION_TITLE).parent
    const stickyShell = headerRow?.parent
    const background = StyleSheet.flatten(stickyShell?.props.style)?.backgroundColor

    // The band paints no flat rectangle: its opaque window is a copy of the
    // player backdrop, so rows hard-clip under it while it reads as transparent.
    expect(background).toBeUndefined()
  })

  test('feeds the pinned band the same backdrop props as the player background', async () => {
    await renderView()

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        blurhash: BLURHASH,
        fallbackColor: LightTheme.surface,
      }),
    )
  })

  test('pins the band texts to fixed white over the artwork backdrop', async () => {
    const { getByText } = await renderView()

    const titleStyle = StyleSheet.flatten(getByText(CONTINUATION_TITLE).props.style)
    const subtitleStyle = StyleSheet.flatten(getByText(CONTINUATION_SUBTITLE).props.style)

    // The band rides the artwork backdrop, not the theme surface: dark theme
    // colors stay light in the light theme too.
    expect(titleStyle?.color).toBe(COLORS.white)
    expect(subtitleStyle?.color).toBe(withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA))
  })

  test('wraps the list in one panel-edge clip with no padded translating block', async () => {
    const { getByText } = await renderView()

    const list = getByText('inline-list:Плейлист')
    let clip = list?.parent
    while (
      clip &&
      !(
        StyleSheet.flatten(clip.props.style)?.flex === 1 &&
        StyleSheet.flatten(clip.props.style)?.overflow === 'hidden'
      )
    )
      clip = clip.parent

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

    const headerRow = screen.getByText(CONTINUATION_TITLE).parent

    expect(StyleSheet.flatten(headerRow?.props.style)?.paddingRight).toBeUndefined()
  })

  test('hands the measured header blocks to the list for the TV viewport trim', async () => {
    const { getByTestId } = await renderView()
    const coverBlock = getByTestId(COVER_BLOCK_TEST_ID)
    const band = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.zIndex === 10,
    )[0]

    expect(band).toBeTruthy()

    await act(async () => {
      coverBlock.props.onLayout({ nativeEvent: { layout: { height: 96 } } })
    })
    await act(async () => {
      band?.props.onLayout?.({ nativeEvent: { layout: { height: 64 } } })
    })

    const listProps = jest.mocked(PlaylistInlineList).mock.calls.at(-1)?.[0]

    expect(listProps?.headerBlockHeight).toBe(160)
  })

  test('gates the list settle on the morph landing', async () => {
    await renderWithProviders(<ViewHarness isMorphing onProgress={() => {}} />)

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).toEqual(expect.objectContaining({ isListSettled: false }))
  })

  test('marks the list settled once the morph is over', async () => {
    await renderWithProviders(<ViewHarness isMorphing={false} onProgress={() => {}} />)

    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]

    expect(listProps).toEqual(expect.objectContaining({ isListSettled: true }))
  })

  test('excludes the cover chrome and the pinned band from the list key domain', async () => {
    await renderView()
    const markedNodes = mockMarkListFocusExcluded.mock.calls.map(
      ([node]) => node as { props?: { style?: unknown; testID?: string } },
    )
    const marksCoverBlock = markedNodes.some(node => node.props?.testID === COVER_BLOCK_TEST_ID)
    const marksStickyBand = markedNodes.some(
      node => StyleSheet.flatten(node.props?.style as never)?.zIndex === 10,
    )

    expect(marksCoverBlock).toBe(true)
    expect(marksStickyBand).toBe(true)
  })
})

describe('<PlaylistInlineView> wide panel variant', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMarkListFocusExcluded.mockClear()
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

  test('keeps the queue content enter pose at identity so the panel owns the motion', async () => {
    await renderView({ isWide: true })

    const morphProgress = morphProgressRef.current
    const enterWorklet = enterWorklets[0]

    if (!morphProgress || !enterWorklet) throw new Error('enter pose was not registered')

    morphProgress.value = 0.4
    expect(enterWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })

    morphProgress.value = 0.7
    expect(enterWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })
  })

  test('pads the wide panel with the panel gutter instead of the screen gutter', async () => {
    await renderView({ isWide: true })

    const root = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.paddingLeft === INDENTS.high && style?.paddingRight === INDENTS.high
    })[0]

    expect(root).toBeTruthy()
  })

  test('adds the lateral safe-area insets to the wide panel gutters', async () => {
    const panelInsets = { left: 12, right: 20, top: 0 }
    await renderView({ insets: panelInsets, isWide: true })

    const root = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return (
        style?.paddingLeft === INDENTS.high + panelInsets.left &&
        style?.paddingRight === INDENTS.high + panelInsets.right
      )
    })[0]

    expect(root).toBeTruthy()
  })

  test('drops the compact cover row from the wide header cell', async () => {
    const { getByTestId, queryByText } = await renderView({ isWide: true })

    expect(queryByText(COMPACT_ROW_TEXT)).toBeNull()
    expect(getByTestId(COVER_BLOCK_TEST_ID)).toBeTruthy()
  })

  test('threads the wide flag into the pinned band', async () => {
    await renderView({ isWide: true })
    const listProps = jest.mocked(PlaylistInlineList).mock.calls[0]?.[0]
    const stickyHeader = listProps?.stickyHeader as { props?: { isWide?: boolean } } | undefined

    expect(stickyHeader?.props?.isWide).toBe(true)
  })

  test('fades the wide pager content at the bottom above the transport row', async () => {
    await renderView({ isWide: true })
    const gradient = screen.getByTestId(FADE_GRADIENT_TEST_ID)

    expect(gradient.props.startPoint).toEqual([0.5, 0])
    expect(gradient.props.endPoint).toEqual([0.5, 1])
    expect(StyleSheet.flatten(gradient.props.style)?.height).toBe(WIDE_QUEUE_FADE_HEIGHT)
    expect(screen.getByTestId('panel-edge-fade-end-spacer')).toBeTruthy()
  })

  test('keeps the narrow pager un-masked without any edge fade', async () => {
    await renderView()
    await renderView({ isWide: false })

    expect(screen.queryByTestId(FADE_GRADIENT_TEST_ID)).toBeNull()
  })
})

describe('<PlaylistInlineView> wide fade mask position', () => {
  test('keeps the fade mask outside the translating pager column so both pages share it', async () => {
    await renderView({ isWide: true })
    const gradient = screen.getByTestId(FADE_GRADIENT_TEST_ID)
    const column = screen.root
      ?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return Array.isArray(style?.transform) && typeof style?.height === 'number'
      })
      .find(node => {
        const style = StyleSheet.flatten(node.props.style)

        return style?.height !== undefined && style.height !== 0
      })
    if (!column) throw new Error('the pager column was not rendered')

    expect(column.queryAll(node => node.props.testID === FADE_GRADIENT_TEST_ID)).toHaveLength(0)
    let ancestor = gradient.parent
    while (ancestor) {
      expect(ancestor).not.toBe(column)
      ancestor = ancestor.parent
    }
    let fadeWrapper = column.parent
    while (fadeWrapper && !fadeWrapper.queryAll(node => node === gradient).length)
      fadeWrapper = fadeWrapper.parent
    if (!fadeWrapper) throw new Error('the fade wrapper was not rendered')

    const wrapperStyle = StyleSheet.flatten(fadeWrapper.props.style)

    expect(wrapperStyle?.flex).toBe(1)
    expect(wrapperStyle?.transform).toBeUndefined()
    expect(fadeWrapper.queryAll(node => node === column)).toHaveLength(1)
  })
})
