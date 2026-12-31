import { act, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { FONT_SIZES } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getWidePlayerComposition } from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTitleFullRect } from './getExpandTitleFullRect'
import { PersistentTitleBlock } from './PersistentTitleBlock'

interface MovingTextCapture {
  autoStart?: boolean
  contentStyle?: unknown
  fadeEdge?: boolean
  followCycle?: { publishCycle?: unknown }
  publishCycle?: unknown
  style?: unknown
  text: string
  viewportWidth?: { value: number }
}

const mockState = {
  mountCount: 0,
  props: [] as MovingTextCapture[],
}

const mockCycle = { leaderOverflows: { value: false } }

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text } = jest.requireActual('react-native')
  const React = jest.requireActual('react')

  return {
    ...actual,
    MovingText: (props: MovingTextCapture) => {
      React.useEffect(() => {
        mockState.mountCount += 1
      }, [])

      mockState.props.push(props)

      return <Text style={props.style}>{props.text}</Text>
    },
    useMarqueeCycle: () => mockCycle,
  }
})

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  APP_MAX_CONTENT_WIDTH: undefined,
  useBarBottomPadding: () => 20,
  useLayoutBaseWidth: () => 400,
  useOrientationInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}))

jest.mock('shared/lib/tv', () => ({
  ...jest.requireActual('shared/lib/tv'),
  useNonTouchPlatform: () => false,
}))

let mockWindowWidth = 400
let mockWindowHeight = 800

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  book: 'Бытие',
  chapter: 1,
  id: 'sermon-1',
  title: 'Первая проповедь',
  verse: 5,
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Тестовая серия',
}

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const renderTitle = async (
  progressValue: number,
  accessible = true,
): Promise<{
  geometry: ExpandFlightGeometry
  progress: SharedValue<number>
  rerender: (value: number) => Promise<void>
}> => {
  const geometry = makeGeometry()
  const progress = makeMutable(progressValue)

  const render = (isAccessible: boolean) => (
    <ExpandFlightProvider value={geometry}>
      <PersistentTitleBlock
        audio={AUDIO}
        tabBarHeight={98}
        playlist={PLAYLIST}
        progress={progress}
        accessible={isAccessible}
      />
    </ExpandFlightProvider>
  )

  const { rerender } = await renderWithProviders(render(accessible))

  return {
    geometry,
    progress,
    rerender: async value => {
      progress.value = value
      await rerender(render(accessible))
    },
  }
}

describe('<PersistentTitleBlock>', () => {
  beforeEach(() => {
    mockState.mountCount = 0
    mockState.props.length = 0
  })

  test('renders the fullscreen TrackInfoRow text content in one block', async () => {
    await renderTitle(0)

    expect(mockState.props.map(props => props.text)).toEqual([AUDIO.title, 'Бытие 1:5'])
    expect(StyleSheet.flatten(mockState.props[0]?.style as never)?.fontSize).toBe(FONT_SIZES.xxl)
    expect(StyleSheet.flatten(mockState.props[1]?.style as never)?.fontSize).toBe(FONT_SIZES.xxl)
  })

  test('keeps a single mounted title block across the flight', async () => {
    const { rerender } = await renderTitle(0)

    expect(mockState.mountCount).toBe(2)
    await rerender(0.4)
    await rerender(0.8)
    await rerender(1)
    expect(mockState.mountCount).toBe(2)
  })

  test('preserves the marquee wiring at rest with the mini overflow viewport', async () => {
    await renderTitle(0)

    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const title = mockState.props.find(props => props.text === AUDIO.title)
    const subtitle = mockState.props.find(props => props.text === 'Бытие 1:5')

    expect(title).toMatchObject({ autoStart: true, fadeEdge: true })
    expect(title?.viewportWidth?.value).toBe(getTitleMarqueeViewportWidth(0, flight))
    expect(title?.contentStyle).toBeDefined()
    expect(subtitle).toMatchObject({ fadeEdge: true })
    expect(subtitle?.autoStart).toBeUndefined()
    expect(subtitle?.followCycle).toBe(title?.publishCycle)
  })

  test('hands the marquee the fullscreen overflow viewport from the first flight frame', async () => {
    await renderTitle(0.01)

    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const title = mockState.props.find(props => props.text === AUDIO.title)

    expect(title?.viewportWidth?.value).toBe(flight.fullRect.width)
    expect(title?.viewportWidth?.value).toBe(getTitleMarqueeViewportWidth(0.01, flight))
  })

  test('keeps the title readable by assistive tech when active', async () => {
    await renderTitle(1)

    expect(mockState.props.some(props => props.text === AUDIO.title)).toBe(true)
    expect(mockState.props.some(props => props.text === 'Бытие 1:5')).toBe(true)
  })
})

describe('<PersistentTitleBlock> local pose', () => {
  test.each([0, 0.25, 0.5, 0.75, 0.9, 1])(
    'composes the per-axis local pose into the container transform at p=%p',
    async progressValue => {
      const { geometry } = await renderTitle(progressValue)
      const nodes =
        screen.root?.queryAll(node =>
          Array.isArray(StyleSheet.flatten(node.props.style)?.transform),
        ) ?? []
      const clip = nodes.find(
        node => StyleSheet.flatten(node.props.style)?.transformOrigin === 'left top',
      )
      const outer = nodes.find(node => node !== clip)
      const flight = getExpandTitleFlightFromChannels(geometry)
      const pose = getLocalExpandTitlePose(progressValue, flight, geometry)
      const outerTransform = StyleSheet.flatten(outer?.props.style)?.transform as Array<
        Record<string, number>
      >
      const clipTransform = StyleSheet.flatten(clip?.props.style)?.transform as Array<
        Record<string, number>
      >

      expect(outerTransform[0].translateX).toBeCloseTo(pose.translateX, 6)
      expect(outerTransform[1].translateY).toBeCloseTo(pose.translateY, 6)
      expect(clipTransform[0].scaleX).toBeCloseTo(pose.clipScaleX, 6)
      expect(clipTransform[1].scaleY).toBeCloseTo(pose.clipScaleY, 6)
    },
  )
})

describe('<PersistentTitleBlock> queue pose', () => {
  beforeEach(() => {
    mockState.mountCount = 0
    mockState.props.length = 0
    playlistScrollYSv.value = 0
    queuePagerProgressSv.value = 0
    queuePagerPageHeightSv.value = 0
  })

  interface TitlePoseInput {
    geometry: ExpandFlightGeometry
    isQueueSurface?: boolean
    morphProgress: number
    pageHeight?: number
    pagerProgress?: number
    progress: number
    scrollY?: number
    showPlaylist?: boolean
  }

  const renderTitlePose = async ({
    geometry,
    isQueueSurface = true,
    morphProgress,
    pageHeight = 0,
    pagerProgress = 0,
    progress,
    scrollY = 0,
    showPlaylist = false,
  }: TitlePoseInput) => {
    playlistScrollYSv.value = scrollY
    queuePagerProgressSv.value = pagerProgress
    queuePagerPageHeightSv.value = pageHeight
    const progressSv = makeMutable(progress)
    const morphSv = makeMutable(morphProgress)
    const view = await renderWithProviders(
      <ExpandFlightProvider value={geometry}>
        <PersistentTitleBlock
          accessible
          audio={AUDIO}
          tabBarHeight={98}
          playlist={PLAYLIST}
          progress={progressSv}
          morphProgress={morphSv}
          isQueueSurface={isQueueSurface}
        />
      </ExpandFlightProvider>,
    )
    if (showPlaylist)
      await act(async () => {
        showPlaylistAtom(view.ctx, true)
      })

    return { ...view, morphSv, progressSv }
  }

  const findClipWindowTop = () => {
    const clipWindow = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.overflow === 'hidden' && style?.top !== undefined && style?.bottom !== undefined
    })[0]

    return (StyleSheet.flatten(clipWindow?.props.style)?.top as number | undefined) ?? 0
  }

  const readComposedTitle = (geometry: ExpandFlightGeometry) => {
    const nodes =
      screen.root?.queryAll(node =>
        Array.isArray(StyleSheet.flatten(node.props.style)?.transform),
      ) ?? []
    const clip = nodes.find(
      node => StyleSheet.flatten(node.props.style)?.transformOrigin === 'left top',
    )
    const outer = nodes.find(node => node !== clip)
    const outerStyle = StyleSheet.flatten(outer?.props.style) as {
      opacity?: number
      transform?: Array<Record<string, number>>
    }
    const clipTransform = StyleSheet.flatten(clip?.props.style)?.transform as Array<
      Record<string, number>
    >
    const flight = getExpandTitleFlightFromChannels(geometry)
    const outerTransform = outerStyle.transform as Array<Record<string, number>>
    const translateX = outerTransform[0].translateX
    const translateY = outerTransform[1].translateY
    const clipScaleX = clipTransform[0].scaleX
    const clipScaleY = clipTransform[1].scaleY

    return {
      clipScaleX,
      clipScaleY,
      height: flight.fullRect.height * clipScaleY,
      left: flight.fullRect.left + translateX,
      opacity: outerStyle.opacity,
      top: flight.fullRect.top + findClipWindowTop() + translateY,
      translateX,
      translateY,
      width: flight.fullRect.width * clipScaleX,
    }
  }

  const readGlyphScale = () => {
    const nodes =
      screen.root?.queryAll(node =>
        Array.isArray(StyleSheet.flatten(node.props.style)?.transform),
      ) ?? []
    const clip = nodes.find(
      node => StyleSheet.flatten(node.props.style)?.transformOrigin === 'left top',
    )
    const clipTransform = StyleSheet.flatten(clip?.props.style)?.transform as Array<
      Record<string, number>
    >
    const contentStyle = mockState.props.at(-1)?.contentStyle as
      { transform?: Array<Record<string, number>> } | undefined
    const contentTransform = contentStyle?.transform
    const contentScaleX = contentTransform?.[0]?.scaleX ?? 1
    const contentScaleY = contentTransform?.[1]?.scaleY ?? 1

    return {
      x: clipTransform[0].scaleX * contentScaleX,
      y: clipTransform[1].scaleY * contentScaleY,
    }
  }

  test('rests exactly on the compact queue row title slot at queue rest', async () => {
    const geometry = makeGeometry()
    await renderTitlePose({ geometry, morphProgress: 1, progress: 1, showPlaylist: true })
    const pose = readComposedTitle(geometry)
    const compact = getQueueCompactSlots(geometry).title

    expect(pose.left).toBeCloseTo(compact.left, 6)
    expect(pose.top).toBeCloseTo(compact.top, 6)
    expect(pose.width).toBeCloseTo(compact.width, 6)
    expect(pose.height).toBeCloseTo(compact.height, 6)
    expect(readGlyphScale().x).toBeCloseTo(FONT_SIZES.lg / FONT_SIZES.xxl, 6)
    expect(readGlyphScale().y).toBeCloseTo(FONT_SIZES.lg / FONT_SIZES.xxl, 6)
  })

  test('starts on the fullscreen title slot and flies with a uniform glyph shrink', async () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).title
    const full = await renderTitlePose({ geometry, morphProgress: 0, progress: 1 })
    const fullPose = readComposedTitle(geometry)

    expect(fullPose.left).toBeCloseTo(flight.fullRect.left, 6)
    expect(fullPose.top).toBeCloseTo(flight.fullRect.top, 6)
    expect(fullPose.width).toBeCloseTo(flight.fullRect.width, 6)
    expect(readGlyphScale().x).toBeCloseTo(1, 6)

    await full.rerender(
      <ExpandFlightProvider value={geometry}>
        <PersistentTitleBlock
          accessible
          audio={AUDIO}
          isQueueSurface
          tabBarHeight={98}
          playlist={PLAYLIST}
          progress={full.progressSv}
          morphProgress={full.morphSv}
        />
      </ExpandFlightProvider>,
    )
    await act(async () => {
      full.morphSv.value = MORPH_ARTWORK_END / 2
    })
    await full.rerender(
      <ExpandFlightProvider value={geometry}>
        <PersistentTitleBlock
          accessible
          audio={AUDIO}
          isQueueSurface
          tabBarHeight={98}
          playlist={PLAYLIST}
          progress={full.progressSv}
          morphProgress={full.morphSv}
        />
      </ExpandFlightProvider>,
    )
    const mid = readComposedTitle(geometry)
    const expectedGlyph = (1 + FONT_SIZES.lg / FONT_SIZES.xxl) / 2

    expect(mid.left).toBeCloseTo((flight.fullRect.left + compact.left) / 2, 6)
    expect(mid.top).toBeCloseTo((flight.fullRect.top + compact.top) / 2, 6)
    expect(mid.width).toBeCloseTo((flight.fullRect.width + compact.width) / 2, 6)
    expect(readGlyphScale().x).toBeCloseTo(expectedGlyph, 6)
    expect(readGlyphScale().y).toBeCloseTo(expectedGlyph, 6)
  })

  test('follows the queue scroll offset at queue rest', async () => {
    const geometry = makeGeometry()
    await renderTitlePose({
      geometry,
      morphProgress: 1,
      progress: 1,
      scrollY: 40,
      showPlaylist: true,
    })
    const compact = getQueueCompactSlots(geometry).title

    expect(readComposedTitle(geometry).top).toBeCloseTo(compact.top - 40, 6)
  })

  test('clips at the panel edge only while the queue surface is active', async () => {
    const geometry = makeGeometry()
    const clipTop = getQueueCompactSlots(geometry).clipTop
    const view = await renderTitlePose({
      geometry,
      isQueueSurface: true,
      morphProgress: 1,
      progress: 1,
    })
    const findClipWindow = () =>
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return style?.overflow === 'hidden' && style?.top !== undefined
      })[0]
    const wrapper = StyleSheet.flatten(findClipWindow()?.props.style)

    expect(wrapper?.top).toBe(clipTop)

    await view.rerender(
      <ExpandFlightProvider value={geometry}>
        <PersistentTitleBlock
          accessible
          audio={AUDIO}
          tabBarHeight={98}
          playlist={PLAYLIST}
          isQueueSurface={false}
          progress={view.progressSv}
          morphProgress={view.morphSv}
        />
      </ExpandFlightProvider>,
    )
    expect(StyleSheet.flatten(findClipWindow()?.props.style)?.top).toBe(0)
  })

  test('never hides or unmounts while the queue opens', async () => {
    const geometry = makeGeometry()
    const progressSv = makeMutable(1)
    const morphSv = makeMutable(0)
    const view = await renderWithProviders(
      <ExpandFlightProvider value={geometry}>
        <PersistentTitleBlock
          accessible
          audio={AUDIO}
          isQueueSurface
          tabBarHeight={98}
          playlist={PLAYLIST}
          progress={progressSv}
          morphProgress={morphSv}
        />
      </ExpandFlightProvider>,
    )
    const firstTitle = screen.getByText(AUDIO.title)

    await act(async () => {
      showPlaylistAtom(view.ctx, true)
    })
    for (const value of [0.2, 0.5, MORPH_ARTWORK_END, 1]) {
      await act(async () => {
        morphSv.value = value
      })
      await view.rerender(
        <ExpandFlightProvider value={geometry}>
          <PersistentTitleBlock
            accessible
            audio={AUDIO}
            isQueueSurface
            tabBarHeight={98}
            playlist={PLAYLIST}
            progress={progressSv}
            morphProgress={morphSv}
          />
        </ExpandFlightProvider>,
      )
      expect(readComposedTitle(geometry).opacity).toBe(1)
      expect(screen.getByText(AUDIO.title)).toBe(firstTitle)
    }
    expect(mockState.mountCount).toBe(2)
  })

  test('rides the queue pager column down with the history pull', async () => {
    const geometry = makeGeometry()
    const compact = getQueueCompactSlots(geometry).title
    await renderTitlePose({
      geometry,
      morphProgress: 1,
      pageHeight: 480,
      pagerProgress: 0.5,
      progress: 1,
      showPlaylist: true,
    })

    expect(readComposedTitle(geometry).top).toBeCloseTo(compact.top + 240, 6)
  })

  test('leaves the queue viewport at history rest and clips the queue layers there', async () => {
    const geometry = makeGeometry()
    const clipTop = getQueueCompactSlots(geometry).clipTop
    const compact = getQueueCompactSlots(geometry).title
    const pageHeight = 480
    const view = await renderTitlePose({
      geometry,
      morphProgress: 1,
      pageHeight,
      pagerProgress: 1,
      progress: 1,
      showPlaylist: true,
    })
    const pose = readComposedTitle(geometry)
    const clipWindow = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.overflow === 'hidden' && style?.top !== undefined
    })[0]
    const clipStyle = StyleSheet.flatten(clipWindow?.props.style)
    const clipBottom = clipTop + pageHeight

    expect(pose.top).toBeCloseTo(compact.top + pageHeight, 6)
    expect(pose.top).toBeGreaterThanOrEqual(clipBottom)
    expect(clipStyle).toEqual(expect.objectContaining({ top: clipTop }))
    expect(view).toBeDefined()
  })

  test('keeps the expand pose when a player collapse overlaps the queue-close flight', async () => {
    const geometry = makeGeometry()
    const base = await renderTitlePose({
      geometry,
      isQueueSurface: false,
      morphProgress: 0,
      progress: 0,
    })
    const basePose = readComposedTitle(geometry)
    const baseGlyph = readGlyphScale()

    await renderTitlePose({
      geometry,
      isQueueSurface: false,
      morphProgress: 0.5,
      progress: 0,
    })
    const overlapPose = readComposedTitle(geometry)
    const overlapGlyph = readGlyphScale()

    expect(overlapPose.left).toBeCloseTo(basePose.left, 6)
    expect(overlapPose.top).toBeCloseTo(basePose.top, 6)
    expect(overlapPose.width).toBeCloseTo(basePose.width, 6)
    expect(overlapPose.height).toBeCloseTo(basePose.height, 6)
    expect(overlapGlyph.x).toBeCloseTo(baseGlyph.x, 6)
    expect(overlapGlyph.y).toBeCloseTo(baseGlyph.y, 6)
    expect(base).toBeDefined()
  })

  test('keeps the queue-rest title readable by assistive tech', async () => {
    const geometry = makeGeometry()
    await renderTitlePose({ geometry, morphProgress: 1, progress: 1, showPlaylist: true })
    const hidden = screen.root?.queryAll(
      node => node.props.importantForAccessibility === 'no-hide-descendants',
    )

    expect(hidden).toHaveLength(0)
  })

  test('drops the viewport clip for the whole queue-close flight so the title flies visibly to the fullscreen slot', async () => {
    const geometry = makeGeometry()
    const clipTop = getQueueCompactSlots(geometry).clipTop
    const view = await renderTitlePose({
      geometry,
      isQueueSurface: true,
      morphProgress: 1,
      pageHeight: 480,
      progress: 1,
      showPlaylist: true,
    })
    const findClipTop = () => {
      const clipWindow = screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          style?.overflow === 'hidden' && style?.top !== undefined && style?.bottom !== undefined
        )
      })[0]

      return StyleSheet.flatten(clipWindow?.props.style)?.top
    }

    const rerender = () =>
      view.rerender(
        <ExpandFlightProvider value={geometry}>
          <PersistentTitleBlock
            accessible
            audio={AUDIO}
            isQueueSurface
            tabBarHeight={98}
            playlist={PLAYLIST}
            progress={view.progressSv}
            morphProgress={view.morphSv}
          />
        </ExpandFlightProvider>,
      )

    for (const q of [0.99, 0.7, 0.4, 0.02, 0]) {
      await act(async () => {
        view.morphSv.value = q
      })
      await rerender()
      expect(findClipTop()).toBe(0)
    }

    const flight = getExpandTitleFlightFromChannels(geometry)
    expect(readComposedTitle(geometry).top).toBeCloseTo(flight.fullRect.top, 6)

    await act(async () => {
      view.morphSv.value = 1
    })
    await rerender()
    expect(findClipTop()).toBe(clipTop)
  })

  test('has no visibility or position gap when the queue surface flag flips at the queue-close end', async () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const findClip = () =>
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          style?.overflow === 'hidden' && style?.top !== undefined && style?.bottom !== undefined
        )
      })[0]
    await renderTitlePose({
      geometry,
      isQueueSurface: true,
      morphProgress: 0,
      progress: 1,
    })
    const surfaceTop = readComposedTitle(geometry).top
    const surfaceClip = findClip()

    await renderTitlePose({
      geometry,
      isQueueSurface: false,
      morphProgress: 0,
      progress: 1,
    })
    const restTop = readComposedTitle(geometry).top
    const restClip = findClip()

    expect(surfaceTop).toBeCloseTo(restTop, 6)
    expect(surfaceTop).toBeCloseTo(flight.fullRect.top, 6)
    expect(StyleSheet.flatten(surfaceClip?.props.style)?.top).toBe(0)
    expect(StyleSheet.flatten(restClip?.props.style)?.top).toBe(0)
  })
})

describe('<PersistentTitleBlock> wide layout', () => {
  test.each([1440, 2560])(
    '%i: paints the fullscreen frame in window coordinates on the TrackInfoRow title slot',
    async windowWidth => {
      const windowHeight = 900
      mockWindowWidth = windowWidth
      mockWindowHeight = windowHeight
      try {
        const geometry: ExpandFlightGeometry = {
          ...makeGeometry(),
          contentWidthShared: makeMutable(windowWidth),
          fullScreenHeightShared: makeMutable(windowHeight),
          screenWidthShared: makeMutable(windowWidth),
        }
        const progress = makeMutable(1)
        await renderWithProviders(
          <ExpandFlightProvider value={geometry}>
            <PersistentTitleBlock
              audio={AUDIO}
              tabBarHeight={98}
              playlist={PLAYLIST}
              progress={progress}
            />
          </ExpandFlightProvider>,
        )
        const middleAreaHeight = getFullscreenMiddleArea(
          { height: windowHeight, width: windowWidth },
          20,
          1,
        ).height
        const fit = getFullscreenArtworkFit({
          fontScale: 1,
          insetsLeft: 0,
          insetsRight: 0,
          insetsTop: 0,
          middleAreaHeight,
          wide: true,
          width: windowWidth,
        })
        const offsetX = getWidePlayerComposition(windowWidth).offsetX
        const fullRect = getExpandTitleFullRect({
          fontScale: 1,
          fullScreenHeight: windowHeight,
          insetsLeft: 0,
          insetsRight: 0,
          insetsTop: 0,
          screenWidth: windowWidth,
          wide: true,
          wideBottomInset: 20,
        })
        const layers =
          screen.root?.queryAll(node => {
            const style = StyleSheet.flatten(node.props.style)

            return (
              style?.position === 'absolute' &&
              style?.left === fullRect.left &&
              style?.top === fullRect.top &&
              style?.width === fullRect.width &&
              style?.height === fullRect.height
            )
          }) ?? []

        expect(offsetX).toBeGreaterThan(0)
        expect(fullRect.left).toBeCloseTo(fit.titleSlotLeft + offsetX, 6)
        expect(layers.length).toBeGreaterThanOrEqual(1)
      } finally {
        mockWindowWidth = 400
        mockWindowHeight = 800
      }
    },
  )
})
