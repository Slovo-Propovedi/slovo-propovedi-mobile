import { act, screen } from '@testing-library/react-native'
import { AppState, type AppStateStatus, Platform, StyleSheet } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { GlassSurface } from 'shared/ui'
import { LightTheme, PLAYER_SIZES, RADIUSES } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { getRestingTransformStyle } from '../../lib/getRestingTransformStyle'
import { COLLAPSE_DURATION_MS } from '../../model/expandDurations'
import { BlurhashBackground } from './BlurhashBackground'
import { ContainerView } from './ContainerView'
import { createStyles } from './styles'

const mockPageTarget = { current: null }
const mockFullscreenContentMount = jest.fn()

jest.mock('../../model/expandFlightContext', () => {
  const mutable = (value: number) => ({ value })
  const geometry = {
    barProgress: mutable(0),
    contentWidthShared: mutable(390),
    fontScaleShared: mutable(1),
    forceWide: false,
    fullScreenHeightShared: mutable(800),
    leftInsetShared: mutable(0),
    nonTouch: false,
    rightInsetShared: mutable(0),
    screenWidthShared: mutable(400),
    tabBarHeightShared: mutable(98),
    topInsetShared: mutable(0),
    wideBottomInsetShared: mutable(20),
  }

  return {
    ExpandFlightProvider: ({ children }: { children: unknown }) => children,
    useExpandFlightGeometry: () => geometry,
  }
})

jest.mock('../FullscreenContent/FullscreenContent', () => {
  const React = jest.requireActual('react')
  const { Text } = jest.requireActual('react-native')
  return {
    FullscreenContent: () => {
      React.useEffect(() => {
        mockFullscreenContentMount()
      }, [])

      return <Text testID='fullscreen-content'>fullscreen</Text>
    },
  }
})

jest.mock('./PlayerEdgeFadesLayer', () => {
  const { View } = jest.requireActual('react-native')
  return { PlayerEdgeFadesLayer: () => <View testID='player-edge-fades' /> }
})

jest.mock('./PersistentTransport', () => {
  const { View } = jest.requireActual('react-native')
  return { PersistentTransport: () => <View testID='persistent-transport' /> }
})

jest.mock('./BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

jest.mock('shared/ui', () => {
  const { Text, View } = jest.requireActual('react-native')
  const glass = jest.requireActual('shared/ui/glass/glass')
  return {
    CoverImage: (props: { uri?: string }) => (
      <View testID='cover-image' accessibilityLabel={props.uri} />
    ),
    createGlassStyles: glass.createGlassStyles,
    getGlassBorder: glass.getGlassBorder,
    getGlassFill: glass.getGlassFill,
    getGlassWash: glass.getGlassWash,
    GLASS: glass.GLASS,
    GlassSurface: jest.fn(() => <View testID='container-glass' />),
    MovingText: (props: { text: string }) => <Text>{props.text}</Text>,
    useMarqueeCycle: () => ({ leaderOverflows: { value: false } }),
    usePageBlurTarget: () => mockPageTarget,
  }
})

jest.mock('expo-status-bar', () => ({
  StatusBar: () => null,
}))

const FULLSCREEN_TEST_ID = 'fullscreen-content'
const COVER_TEST_ID = 'cover-image'
const EDGE_FADES_TEST_ID = 'player-edge-fades'
const CONTAINER_GLASS_TEST_ID = 'container-glass'
const AUDIO_URL = 'https://example.com/audio.mp3'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: AUDIO_URL,
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST_BLURHASH = 'PLAYLIST?wKcjK'

const PLAYLIST: PlaylistData = {
  artwork: null,
  artworkBlurhash: PLAYLIST_BLURHASH,
  id: 'playlist-1',
  sermons: [],
  title: 'Тестовый плейлист',
}

const baseProps = {
  audio: AUDIO,
  closeFullscreen: jest.fn(),
  collapsedGlassStyle: { borderTopLeftRadius: PLAYER_SIZES.miniPlayerHeight / 2 },
  containerStyle: {},
  currentTheme: LightTheme,
  expanded: false,
  expandedGlassStyle: {},
  flightGlassStyle: {},
  fullScreenHeight: 800,
  fullStyle: {},
  panGesture: {} as GestureType,
  playlist: PLAYLIST,
  progress: { value: 0 } as unknown as SharedValue<number>,
  restingTransformStyle: {},
  screenWidth: 400,
  settledExpandedSv: makeMutable(false),
  sheetVisibilityStyle: {},
  styles: createStyles(LightTheme),
  tabBarHeight: 98,
}

const mockListeners: Array<(state: AppStateStatus) => void> = []

beforeEach(() => {
  jest.mocked(BlurhashBackground).mockClear()
  mockListeners.length = 0
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    mockListeners.push(listener)
    return {
      remove: () => {
        const index = mockListeners.indexOf(listener)
        if (index >= 0) mockListeners.splice(index, 1)
      },
    }
  })
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const emitState = (state: AppStateStatus) => {
  for (const listener of mockListeners) listener(state)
}

const findContainerNode = () =>
  screen.root?.queryAll(instance => StyleSheet.flatten(instance.props.style)?.zIndex === 200)[0]

const findGlassNode = () =>
  screen.root?.queryAll(instance => StyleSheet.flatten(instance.props.style)?.zIndex === 160)[0]

const CONTAINER_TRANSFORM = [
  { translateX: 25 },
  { translateY: 654 },
  { scaleX: 0.875 },
  { scaleY: 0.06 },
]
const RESTING_TRANSFORM = [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }]

describe('<ContainerView> pointer events', () => {
  test('lets touches through the collapsed container while keeping the transport interactive', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

    expect(findContainerNode()?.props.pointerEvents).toBe('box-none')
  })

  test('captures touches once the container is expanded to fullscreen', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded />)

    expect(findContainerNode()?.props.pointerEvents).toBe('auto')
  })

  test('marks the pre-mounted fullscreen sheet inert on web until the expanded rest settles', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const findSheetNode = () => {
        let node = screen.getByTestId(FULLSCREEN_TEST_ID).parent

        while (node && node.props.pointerEvents === undefined) node = node.parent

        return node
      }

      const { rerender } = await renderWithProviders(
        <ContainerView {...baseProps} expanded={false} />,
      )

      expect(findSheetNode()?.props.inert).toBe(true)

      await rerender(<ContainerView {...baseProps} expanded isExpandedSettled={false} />)
      expect(findSheetNode()?.props.inert).toBe(true)

      await rerender(<ContainerView {...baseProps} expanded isExpandedSettled />)
      expect(findSheetNode()?.props.inert).toBeUndefined()
    } finally {
      restore.restore()
    }
  })
})

describe('<ContainerView> background artwork layers', () => {
  test('renders no surface overlay above the background artwork', async () => {
    // Regression: the legacy miniOverlay (theme.surface + RADIUSES.round, absoluteFill,
    // mounted above the artwork) painted an oval sheet over the expanding artwork
    // during the expand/collapse morph. The single substrate is the container's
    // glass surface below the cover.
    await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

    const overlayNodes = screen.root?.queryAll(
      instance => StyleSheet.flatten(instance.props.style)?.borderRadius === RADIUSES.round,
    )

    expect(overlayNodes ?? []).toHaveLength(0)
  })

  test('renders the shared glass surface as the container substrate', async () => {
    const { rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    const glass = screen.getByTestId(CONTAINER_GLASS_TEST_ID)
    const glassProps = jest.mocked(GlassSurface).mock.calls.at(-1)?.[0]

    expect(glassProps).toMatchObject({
      blurTarget: mockPageTarget,
      isLight: true,
      // The resting blur glass carries the committed static pill radius.
      radius: PLAYER_SIZES.miniPlayerHeight / 2,
    })
    expect(glassProps?.radiusStyle).toBeUndefined()
    // The container root stays transparent: the shared glass paints the fill,
    // blur, hairline rim and sheen (one substrate for pill and fullscreen).
    expect(StyleSheet.flatten(findContainerNode()?.props.style)?.backgroundColor).toBeUndefined()

    await rerender(<ContainerView {...baseProps} expanded />)
    expect(screen.getByTestId(CONTAINER_GLASS_TEST_ID)).toBe(glass)
    expect(
      screen.root?.queryAll(node => node.props.testID === CONTAINER_GLASS_TEST_ID),
    ).toHaveLength(1)
  })

  test('keeps the container resting transform identical to the mini pill geometry', () => {
    for (const isWideLayout of [false, true]) {
      const screenWidth = isWideLayout ? 1024 : 400
      const input = {
        barCollapsed: false,
        contentWidth: 390,
        expanded: false,
        fullScreenHeight: 800,
        isWideLayout,
        screenWidth,
        tabBarHeight: 98,
        wideBottomInset: 20,
      }
      const pill = getMiniPlayerGeometry({ ...input, barProgress: 0 })
      const [{ translateX }, { translateY }, { scaleX }, { scaleY }] =
        getRestingTransformStyle(input).transform

      expect(translateX).toBeCloseTo(pill.left, 9)
      expect(translateY).toBeCloseTo(pill.top, 9)
      expect(translateX + screenWidth * scaleX).toBeCloseTo(pill.left + pill.width, 9)
      expect(translateY + 800 * scaleY).toBeCloseTo(pill.top + pill.height, 9)
    }
  })
})

describe('<ContainerView> edge fade layering', () => {
  const testIdsInTreeOrder = () =>
    (screen.root?.queryAll(node => typeof node.props.testID === 'string') ?? []).map(node =>
      String(node.props.testID),
    )

  test('mounts the readability fades from the first commit below the cover and fullscreen text', async () => {
    const { rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    const firstEdgeFades = screen.getByTestId(EDGE_FADES_TEST_ID)

    await rerender(<ContainerView {...baseProps} expanded />)
    expect(screen.getByTestId(EDGE_FADES_TEST_ID)).toBe(firstEdgeFades)

    const ids = testIdsInTreeOrder()
    const edgeIndex = ids.indexOf(EDGE_FADES_TEST_ID)

    expect(edgeIndex).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf(CONTAINER_GLASS_TEST_ID)).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf(CONTAINER_GLASS_TEST_ID)).toBeLessThan(edgeIndex)
    expect(edgeIndex).toBeLessThan(ids.indexOf(COVER_TEST_ID))
    expect(edgeIndex).toBeLessThan(ids.indexOf(FULLSCREEN_TEST_ID))
  })
})

describe('<ContainerView> fullscreen gating', () => {
  test('pre-mounts FullscreenContent at player idle while collapsed and hidden', async () => {
    mockFullscreenContentMount.mockClear()
    const { getByTestId } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} sheetVisibilityStyle={{ opacity: 0 }} />,
    )
    const content = getByTestId(FULLSCREEN_TEST_ID)

    expect(content).toBeTruthy()
    expect(mockFullscreenContentMount).toHaveBeenCalledTimes(1)
    expect(StyleSheet.flatten(content.parent?.props.style)).toMatchObject({ opacity: 0 })
  })

  test('expand flip does not trigger a mount commit (already pre-mounted)', async () => {
    mockFullscreenContentMount.mockClear()
    const { getByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    const idle = getByTestId(FULLSCREEN_TEST_ID)
    expect(mockFullscreenContentMount).toHaveBeenCalledTimes(1)

    await rerender(<ContainerView {...baseProps} expanded />)

    expect(getByTestId(FULLSCREEN_TEST_ID)).toBe(idle)
    expect(mockFullscreenContentMount).toHaveBeenCalledTimes(1)
  })

  test('keeps the same FullscreenContent mounted across repeated collapse/expand cycles', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    mockFullscreenContentMount.mockClear()
    const { getByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    const idle = getByTestId(FULLSCREEN_TEST_ID)

    await rerender(<ContainerView {...baseProps} expanded />)
    await rerender(<ContainerView {...baseProps} expanded={false} />)
    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBe(idle)

    await rerender(<ContainerView {...baseProps} expanded />)
    await rerender(<ContainerView {...baseProps} expanded={false} />)
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBe(idle)
    expect(mockFullscreenContentMount).toHaveBeenCalledTimes(1)
  })

  test('keeps FullscreenContent mounted when AppState resumes collapsed', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    mockFullscreenContentMount.mockClear()
    const { getByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )
    const mounted = getByTestId(FULLSCREEN_TEST_ID)

    await rerender(<ContainerView {...baseProps} expanded={false} />)
    await act(async () => {
      emitState('active')
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })

    expect(getByTestId(FULLSCREEN_TEST_ID)).toBe(mounted)
    expect(mockFullscreenContentMount).toHaveBeenCalledTimes(1)
  })

  test('renders the pre-mounted fullscreen layer alongside non-fullscreen layers while collapsed', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

    expect(screen.root?.queryAll(node => node.props.testID === FULLSCREEN_TEST_ID)).toHaveLength(1)
    expect(screen.root?.queryAll(node => node.props.testID === COVER_TEST_ID)).toHaveLength(1)
  })

  test('mounts the album-art cover once across mini rest → expand → fullscreen rest', async () => {
    const progress = { value: 0 } as unknown as SharedValue<number>
    const { rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} progress={progress} />,
    )
    const first = screen.root?.queryAll(node => node.props.testID === COVER_TEST_ID)[0]

    expect(first).toBeTruthy()
    expect(screen.root?.queryAll(node => node.props.testID === COVER_TEST_ID)).toHaveLength(1)

    progress.value = 0.4
    await rerender(<ContainerView {...baseProps} expanded progress={progress} />)
    progress.value = 1
    await rerender(<ContainerView {...baseProps} expanded={false} progress={progress} />)

    const after = screen.root?.queryAll(node => node.props.testID === COVER_TEST_ID)[0]

    expect(after).toBe(first)
    expect(screen.root?.queryAll(node => node.props.testID === COVER_TEST_ID)).toHaveLength(1)
  })

  test('keeps the blurhash backdrop mounted while collapsed so it is decoded before the pill grows', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ blurhash: AUDIO.artworkBlurhash }),
    )
  })

  test('feeds the audio blurhash into the background layer', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded />)

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ blurhash: AUDIO.artworkBlurhash }),
    )
  })

  test('falls back to the playlist blurhash when the sermon has none', async () => {
    const audioWithoutHash: AudioPlayerData = { ...AUDIO, artworkBlurhash: null }

    await renderWithProviders(
      <ContainerView {...baseProps} expanded playlist={PLAYLIST} audio={audioWithoutHash} />,
    )

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ blurhash: PLAYLIST_BLURHASH }),
    )
  })

  test('prefers the sermon blurhash over the playlist one', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded playlist={PLAYLIST} />)

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ blurhash: AUDIO.artworkBlurhash }),
    )
  })

  test('keeps the container and the flight glass on the transform fast path', async () => {
    await renderWithProviders(
      <ContainerView
        {...baseProps}
        expanded={false}
        containerStyle={{ transform: CONTAINER_TRANSFORM }}
        flightGlassStyle={{ transform: CONTAINER_TRANSFORM }}
        collapsedGlassStyle={{ left: 22, top: 12, width: 280 }}
        restingTransformStyle={{ transform: RESTING_TRANSFORM }}
      />,
    )
    const containerStyle = StyleSheet.flatten(findContainerNode()?.props.style)
    const glassSlotStyle = StyleSheet.flatten(findGlassNode()?.props.style)
    const flightGlassNode = screen.root?.queryAll(instance => {
      const style = StyleSheet.flatten(instance.props.style)
      return style?.transformOrigin === 'top left' && style?.width === 400 && style?.height === 800
    })[0]
    const flightGlassNodeStyle = StyleSheet.flatten(flightGlassNode?.props.style)
    const blurNode = screen.root?.queryAll(
      instance => StyleSheet.flatten(instance.props.style)?.left === 22,
    )[0]
    const blurStyle = StyleSheet.flatten(blurNode?.props.style)

    expect(containerStyle).toMatchObject({
      height: 800,
      left: 0,
      position: 'absolute',
      top: 0,
      transformOrigin: 'top left',
      width: 400,
    })
    // restingTransformStyle comes after the animated handle in the array and
    // wins at the shadow-tree (last-wins) level.
    expect(containerStyle?.transform).toEqual(RESTING_TRANSFORM)
    // The glass slot is a plain fullscreen layer: no geometry animation.
    expect(glassSlotStyle).toMatchObject({ position: 'absolute', zIndex: 160 })
    expect(glassSlotStyle).not.toHaveProperty('transformOrigin')
    expect(glassSlotStyle?.transform).toBeUndefined()
    // Both representations are children of the slot; the flight glass shares
    // the fullscreen transform box and the resting transform, no layout props.
    expect(flightGlassNodeStyle).toMatchObject({
      height: 800,
      left: 0,
      position: 'absolute',
      top: 0,
      transformOrigin: 'top left',
      width: 400,
    })
    expect(flightGlassNodeStyle?.transform).toEqual(RESTING_TRANSFORM)
    // The hardware-blur layer stays static at its committed resting layout.
    expect(blurStyle).toMatchObject({
      left: 22,
      overflow: 'hidden',
      position: 'absolute',
      top: 12,
      transform: [{ translateY: 0 }],
      width: 280,
    })
  })
})
