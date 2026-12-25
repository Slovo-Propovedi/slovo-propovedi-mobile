import { act, screen } from '@testing-library/react-native'
import { AppState, type AppStateStatus, StyleSheet } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { GlassSurface } from 'shared/ui'
import { keyboardBottomInsetSv, setKeyboardLiftSuppressed } from 'shared/ui/layout'
import { LightTheme, PLAYER_SIZES, RADIUSES } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { getRestingContainerStyle } from '../../lib/getRestingContainerStyle'
import { COLLAPSE_DURATION_MS } from '../../model/expandDurations'
import { BlurhashBackground } from './BlurhashBackground'
import { ContainerView } from './ContainerView'
import { createStyles } from './styles'

const mockPageTarget = { current: null }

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
    wideBottomInsetShared: mutable(20),
  }

  return {
    ExpandFlightProvider: ({ children }: { children: unknown }) => children,
    useExpandFlightGeometry: () => geometry,
  }
})

jest.mock('../FullscreenContent/FullscreenContent', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    FullscreenContent: () => <Text testID='fullscreen-content'>fullscreen</Text>,
  }
})

jest.mock('./PlayerEdgeFadesLayer', () => {
  const { View } = jest.requireActual('react-native')
  return { PlayerEdgeFadesLayer: () => <View testID='player-edge-fades' /> }
})

jest.mock('./BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

jest.mock('shared/ui', () => {
  const { Text, View } = jest.requireActual('react-native')
  return {
    CoverImage: (props: { uri?: string }) => (
      <View testID='cover-image' accessibilityLabel={props.uri} />
    ),
    createGlassStyles: jest.requireActual('shared/ui/glass/glass').createGlassStyles,
    getGlassFill: jest.requireActual('shared/ui/glass/glass').getGlassFill,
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
  containerStyle: {},
  currentTheme: LightTheme,
  expanded: false,
  fullStyle: {},
  onLayout: jest.fn(),
  panGesture: {} as GestureType,
  playlist: PLAYLIST,
  progress: { value: 0 } as unknown as SharedValue<number>,
  restingContainerStyle: {},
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

// The keyboard lift layer is the only node carrying a translateY transform.
const findLift = () =>
  screen.root?.queryAll(instance => {
    const transform = StyleSheet.flatten(instance.props.style)?.transform

    return Array.isArray(transform) && transform.some(entry => 'translateY' in entry)
  })[0]

describe('<ContainerView> pointer events', () => {
  test('lets touches through the collapsed container so the mini pill receives them', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

    expect(findContainerNode()?.props.pointerEvents).toBe('none')
  })

  test('captures touches once the container is expanded to fullscreen', async () => {
    await renderWithProviders(<ContainerView {...baseProps} expanded />)

    expect(findContainerNode()?.props.pointerEvents).toBe('auto')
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

  test('renders the shared glass surface as the container substrate from the rest commit', async () => {
    const { rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    const glass = screen.getByTestId(CONTAINER_GLASS_TEST_ID)
    const glassProps = jest.mocked(GlassSurface).mock.calls.at(-1)?.[0]

    expect(glassProps).toMatchObject({
      blurTarget: mockPageTarget,
      isLight: true,
      radius: RADIUSES.round,
    })
    expect(glassProps?.radiusStyle).toMatchObject({
      borderRadius: PLAYER_SIZES.miniPlayerHeight / 2,
    })
    // The container root stays transparent: the shared glass paints the fill,
    // blur, hairline rim and sheen (one substrate for pill and fullscreen).
    expect(StyleSheet.flatten(findContainerNode()?.props.style)?.backgroundColor).toBeUndefined()

    await rerender(<ContainerView {...baseProps} expanded />)
    expect(screen.getByTestId(CONTAINER_GLASS_TEST_ID)).toBe(glass)
    expect(
      screen.root?.queryAll(node => node.props.testID === CONTAINER_GLASS_TEST_ID),
    ).toHaveLength(1)
  })

  test('keeps the container resting glass geometry identical to the mini pill geometry', () => {
    for (const isWideLayout of [false, true]) {
      const input = {
        barCollapsed: false,
        contentWidth: 390,
        expanded: false,
        fullScreenHeight: 800,
        isWideLayout,
        screenWidth: isWideLayout ? 1024 : 400,
        tabBarHeight: 98,
        wideBottomInset: 20,
      }
      const pill = getMiniPlayerGeometry({ ...input, barProgress: 0 })
      const resting = getRestingContainerStyle(input)

      expect(resting).toEqual({
        borderBottomLeftRadius: pill.radius,
        borderBottomRightRadius: pill.radius,
        borderTopLeftRadius: pill.radius,
        borderTopRightRadius: pill.radius,
        bottom: pill.bottom,
        left: pill.left,
        top: pill.top,
        width: pill.width,
      })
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
  test('mounts FullscreenContent as soon as the expanded prop flips', async () => {
    const { getByTestId, queryByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()

    await rerender(<ContainerView {...baseProps} expanded />)

    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()
  })

  test('keeps FullscreenContent unmounted while collapsed', async () => {
    const { queryByTestId } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )

    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
  })

  test('stays unmounted at rest after open → collapse', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { queryByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )

    await rerender(<ContainerView {...baseProps} expanded={false} />)

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
  })

  test('keeps FullscreenContent mounted during the collapse window, then unmounts', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { getByTestId, queryByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()

    await rerender(<ContainerView {...baseProps} expanded={false} />)
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS)
    })
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
  })

  test('unmounts FullscreenContent only after COLLAPSE_DURATION_MS', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { getByTestId, queryByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )
    await rerender(<ContainerView {...baseProps} expanded={false} />)

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS - 1)
    })
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()

    await act(async () => {
      jest.advanceTimersByTime(1)
    })
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
  })

  test('re-expanding during the collapse window cancels the pending unmount', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { getByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )
    await rerender(<ContainerView {...baseProps} expanded={false} />)
    await rerender(<ContainerView {...baseProps} expanded />)

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()
  })

  test('snaps the mount flag immediately when AppState resumes while collapsed', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { getByTestId, queryByTestId, rerender } = await renderWithProviders(
      <ContainerView {...baseProps} expanded />,
    )
    await rerender(<ContainerView {...baseProps} expanded={false} />)
    expect(getByTestId(FULLSCREEN_TEST_ID)).toBeTruthy()

    await act(async () => {
      emitState('active')
    })
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
  })

  test('renders non-fullscreen layers while collapsed (MiniPlayer path unaffected)', async () => {
    const { queryByTestId } = await renderWithProviders(
      <ContainerView {...baseProps} expanded={false} />,
    )
    expect(queryByTestId(FULLSCREEN_TEST_ID)).toBeNull()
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

  test('follows the keyboard while collapsed and stays put at fullscreen', async () => {
    keyboardBottomInsetSv.value = 200

    try {
      const { rerender } = await renderWithProviders(
        <ContainerView {...baseProps} expanded={false} />,
      )

      expect(StyleSheet.flatten(findLift()?.props.style)?.transform).toEqual([{ translateY: -200 }])

      await rerender(<ContainerView {...baseProps} expanded />)

      expect(StyleSheet.flatten(findLift()?.props.style)?.transform).toEqual([{ translateY: 0 }])
    } finally {
      keyboardBottomInsetSv.value = 0
    }
  })

  test('stays under the keyboard when the lift is suppressed', async () => {
    keyboardBottomInsetSv.value = 200
    setKeyboardLiftSuppressed(true)

    try {
      await renderWithProviders(<ContainerView {...baseProps} expanded={false} />)

      expect(StyleSheet.flatten(findLift()?.props.style)?.transform).toEqual([{ translateY: 0 }])
    } finally {
      keyboardBottomInsetSv.value = 0
      setKeyboardLiftSuppressed(false)
    }
  })
})
