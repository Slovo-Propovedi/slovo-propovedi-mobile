import { act, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue, useSharedValue } from 'react-native-reanimated'
import { isSearchChromeRetractAtom } from 'features/sermon-search/@x/barMorph'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { RADIUSES } from 'shared/ui/theme'
import { getFullscreenArtworkSize } from '../../lib/fullscreenArtworkFit'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getWideQueuePanelWidth } from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getMiniArtworkSize } from './miniArtworkSlot'
import { PersistentCover } from './PersistentCover'

let mockWindowHeight = 800
let mockWindowWidth = 400
let mockNativeFrame: { height: number; width: number } | null = null
let mockFrameInsets: { bottom: number; left: number; right: number; top: number } | null = null

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
  useNativeFrameInsets: () => mockFrameInsets,
  useNativeWindowFrame: () => mockNativeFrame,
}))

jest.mock('../../lib/useMiniPillShiftTranslateY', () => ({
  useMiniPillShiftTranslateY: () => ({ value: 0 }),
}))

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View } = jest.requireActual('react-native')
  return {
    ...actual,
    CoverImage: (props: { uri?: string }) => (
      <View accessibilityLabel={props.uri} testID='persistent-cover-artwork' />
    ),
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: 'https://example.com/cover.jpg',
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: 'https://example.com/audio.mp3',
  cover: {
    blurhash: 'LKO2?wKcjK',
    bottomColor: null,
    imageHeight: 500,
    imageWidth: 500,
    primaryColor: '#445566',
  },
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

type StyleWorklet = () => {
  borderRadius: number
  opacity: number
  transform: Array<Record<string, number>>
}

const composedVisualScale = (
  pose: ReturnType<StyleWorklet>,
  progress: number,
  geometry: ExpandFlightGeometry,
) => {
  const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progress, geometry)
  const localScaleX = pose.transform[2].scaleX
  const localScaleY = pose.transform[3].scaleY

  return { x: localScaleX * scaleX, y: localScaleY * scaleY }
}

const composedScreenCenter = (
  pose: ReturnType<StyleWorklet>,
  progress: number,
  geometry: ExpandFlightGeometry,
  clipTop = 0,
) => {
  const flight = getExpandArtworkFlightFromChannels(geometry)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    geometry,
  )
  const local = pose.transform as Array<Record<string, number>>

  return {
    x: translateX + scaleX * (flight.endCenterX + (local[0]?.translateX ?? 0)),
    y: translateY + scaleY * (clipTop + flight.endCenterY + (local[1]?.translateY ?? 0)),
  }
}

const NO_POSE_MESSAGE = 'cover pose was not evaluated'
const worklets: StyleWorklet[] = []
const progressRef: { current: null | SharedValue<number> } = { current: null }
const readProgress = (): null | SharedValue<number> => progressRef.current

const createGeometry = (): ExpandFlightGeometry => ({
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

const Harness = ({
  isQueueSurface = false,
  morph,
  onReady,
}: {
  isQueueSurface?: boolean
  morph: SharedValue<number>
  onReady: (progress: SharedValue<number>) => void
}) => {
  const progress = useSharedValue(0)
  onReady(progress)

  return (
    <PersistentCover
      audio={AUDIO}
      tabBarHeight={98}
      progress={progress}
      morphProgress={morph}
      blurhash='LKO2?wKcjK'
      backgroundColor='#445566'
      isQueueSurface={isQueueSurface}
    />
  )
}

const renderCover = async (
  geometry = createGeometry(),
  options: { isQueueSurface?: boolean; morph?: number } = {},
) => {
  worklets.length = 0
  progressRef.current = null
  miniPillOpacitySv.value = 1
  playlistScrollYSv.value = 0
  queuePagerProgressSv.value = 0
  queuePagerPageHeightSv.value = 0
  const morph = makeMutable(options.morph ?? 0)

  const view = await renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <Harness
        morph={morph}
        isQueueSurface={options.isQueueSurface}
        onReady={progress => {
          progressRef.current = progress
        }}
      />
    </ExpandFlightProvider>,
  )
  const progress = readProgress()
  if (!progress) throw new Error('progress was not exposed')

  return {
    clip: () => worklets.at(-2)?.(),
    ctx: view.ctx,
    geometry,
    morph,
    pose: () => worklets.at(-1)?.(),
    progress,
    rerender: view.rerender,
  }
}

const findArtwork = () =>
  screen.root?.queryAll(node => node.props.testID === 'persistent-cover-artwork')[0]

const countArtwork = () =>
  screen.root?.queryAll(node => node.props.testID === 'persistent-cover-artwork').length

describe('<PersistentCover>', () => {
  beforeEach(() => {
    mockWindowHeight = 800
    mockWindowWidth = 400
    mockNativeFrame = null
    mockFrameInsets = null
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps one continuously mounted artwork instance across rest → flight → fullscreen rest', async () => {
    const { progress } = await renderCover()
    const first = findArtwork()

    expect(first).toBeTruthy()
    expect(countArtwork()).toBe(1)

    for (const value of [0.2, 0.45, 0.7, 1]) {
      await act(async () => {
        progress.value = value
      })

      expect(findArtwork()).toBe(first)
      expect(countArtwork()).toBe(1)
    }

    // Collapse back to the pill: still the same instance.
    await act(async () => {
      progress.value = 0
    })

    expect(findArtwork()).toBe(first)
  })

  test('stays mounted (hidden) while the details overlay owns the surface', async () => {
    const { ctx, pose, progress } = await renderCover()
    const first = findArtwork()

    progress.value = 0.3
    await act(async () => {
      showDetailsAtom(ctx, true)
    })
    expect(pose()?.opacity).toBe(0)
    expect(findArtwork()).toBe(first)

    await act(async () => {
      showDetailsAtom(ctx, false)
    })
    expect(pose()?.opacity).toBe(1)
    expect(countArtwork()).toBe(1)
  })

  test('flies continuously to the compact queue cover slot without disappearing', async () => {
    const geometry = createGeometry()
    const {
      geometry: live,
      morph,
      pose,
      progress,
    } = await renderCover(geometry, {
      isQueueSurface: true,
      morph: 0,
    })
    const flight = getExpandArtworkFlightFromChannels(live)
    const compact = getQueueCompactSlots(live).cover
    progress.value = 1

    const atCover = pose()
    if (!atCover) throw new Error(NO_POSE_MESSAGE)
    const coverCenter = composedScreenCenter(atCover, 1, live)

    expect(atCover.opacity).toBe(1)
    expect(coverCenter.x).toBeCloseTo(flight.endCenterX, 6)
    expect(coverCenter.y).toBeCloseTo(flight.endCenterY, 6)

    for (const value of [0.15, 0.35, MORPH_ARTWORK_END / 2, MORPH_ARTWORK_END, 1]) {
      morph.value = value
      const sampled = pose()
      if (!sampled) throw new Error(NO_POSE_MESSAGE)
      expect(sampled.opacity).toBe(1)
    }

    morph.value = MORPH_ARTWORK_END
    const landed = pose()
    if (!landed) throw new Error(NO_POSE_MESSAGE)
    const landedCenter = composedScreenCenter(landed, 1, live)
    const landedSize = flight.fullSize * composedVisualScale(landed, 1, live).x

    expect(landedCenter.x).toBeCloseTo(compact.left + compact.size / 2, 6)
    expect(landedCenter.y).toBeCloseTo(compact.top + compact.size / 2, 6)
    expect(landedSize).toBeCloseTo(compact.size, 6)
  })

  test('lands halfway between the two slots at half the artwork window', async () => {
    const geometry = createGeometry()
    const {
      geometry: live,
      morph,
      pose,
      progress,
    } = await renderCover(geometry, {
      isQueueSurface: true,
    })
    const flight = getExpandArtworkFlightFromChannels(live)
    const compact = getQueueCompactSlots(live).cover
    progress.value = 1
    morph.value = MORPH_ARTWORK_END / 2
    const mid = pose()
    if (!mid) throw new Error(NO_POSE_MESSAGE)
    const center = composedScreenCenter(mid, 1, live)
    const size = flight.fullSize * composedVisualScale(mid, 1, live).x
    const compactCenterX = compact.left + compact.size / 2
    const compactCenterY = compact.top + compact.size / 2

    expect(center.x).toBeCloseTo((flight.endCenterX + compactCenterX) / 2, 6)
    expect(center.y).toBeCloseTo((flight.endCenterY + compactCenterY) / 2, 6)
    expect(size).toBeCloseTo((flight.fullSize + compact.size) / 2, 6)
  })

  test('follows the queue scroll offset on the landed compact slot', async () => {
    const geometry = createGeometry()
    const {
      geometry: live,
      morph,
      pose,
      progress,
    } = await renderCover(geometry, {
      isQueueSurface: true,
      morph: 1,
    })
    const compact = getQueueCompactSlots(live).cover
    playlistScrollYSv.value = 40
    progress.value = 1
    morph.value = 1
    const landed = pose()
    if (!landed) throw new Error(NO_POSE_MESSAGE)
    const center = composedScreenCenter(landed, 1, live, getQueueCompactSlots(live).clipTop)

    expect(center.x).toBeCloseTo(compact.left + compact.size / 2, 6)
    expect(center.y).toBeCloseTo(compact.top + compact.size / 2 - 40, 6)
  })

  test('clips the landed cover at the panel edge only while the queue surface is active', async () => {
    const geometry = createGeometry()
    const clipTop = getQueueCompactSlots(geometry).clipTop
    const view = await renderCover(geometry, { isQueueSurface: true, morph: 1 })
    view.progress.value = 1
    queuePagerPageHeightSv.value = 480
    const queueClip = view.clip() as { bottom?: number; top?: number }

    expect(queueClip.top).toBe(clipTop)
    expect(queueClip.bottom).toBe(800 - clipTop - 480)

    await view.rerender(
      <ExpandFlightProvider value={geometry}>
        <Harness
          morph={view.morph}
          isQueueSurface={false}
          onReady={progress => {
            progressRef.current = progress
          }}
        />
      </ExpandFlightProvider>,
    )
    const fullClip = view.clip() as { bottom?: number; top?: number }

    expect(fullClip.top).toBe(0)
    expect(fullClip.bottom).toBe(0)
  })

  test('rides the queue pager column down with the history pull and leaves the viewport at history rest', async () => {
    const geometry = createGeometry()
    const {
      geometry: live,
      morph,
      pose,
      progress,
    } = await renderCover(geometry, {
      isQueueSurface: true,
      morph: 1,
    })
    const compact = getQueueCompactSlots(live).cover
    const clipTop = getQueueCompactSlots(live).clipTop
    const PAGE_HEIGHT = 480
    progress.value = 1
    morph.value = 1
    queuePagerPageHeightSv.value = PAGE_HEIGHT

    queuePagerProgressSv.value = 0.5
    const midPose = pose()
    if (!midPose) throw new Error(NO_POSE_MESSAGE)
    const midCenter = composedScreenCenter(midPose, 1, live, clipTop)

    expect(midCenter.x).toBeCloseTo(compact.left + compact.size / 2, 6)
    expect(midCenter.y).toBeCloseTo(compact.top + compact.size / 2 + PAGE_HEIGHT / 2, 6)

    queuePagerProgressSv.value = 1
    const historyPose = pose()
    if (!historyPose) throw new Error(NO_POSE_MESSAGE)
    const historyCenter = composedScreenCenter(historyPose, 1, live, clipTop)
    const historyTop = historyCenter.y - compact.size / 2
    const clipBottom = clipTop + PAGE_HEIGHT

    expect(historyCenter.y).toBeCloseTo(compact.top + compact.size / 2 + PAGE_HEIGHT, 6)
    expect(historyTop).toBeGreaterThanOrEqual(clipBottom)
  })

  test('chains a player collapse that overlaps the queue-close flight without a stale pose near the pill', async () => {
    const geometry = createGeometry()
    const {
      geometry: live,
      morph,
      pose,
      progress,
    } = await renderCover(geometry, {
      isQueueSurface: true,
      morph: 1,
    })
    const flight = getExpandArtworkFlightFromChannels(live)
    const compact = getQueueCompactSlots(live).cover
    progress.value = 1
    morph.value = 1

    // Pager rest: cover sits on the compact slot.
    const queuePose = pose()
    if (!queuePose) throw new Error(NO_POSE_MESSAGE)
    expect(composedScreenCenter(queuePose, 1, live).x).toBeCloseTo(
      compact.left + compact.size / 2,
      6,
    )

    // Both flights overlap mid-way: the pose stays a valid scaled square.
    progress.value = 0.5
    morph.value = 0.5
    const overlap = pose()
    if (!overlap) throw new Error(NO_POSE_MESSAGE)
    const overlapScale = composedVisualScale(overlap, 0.5, live)

    expect(overlapScale.x).toBeGreaterThan(0)
    expect(overlapScale.y).toBeGreaterThan(0)

    // Collapse lands on the pill even with a residual queue-close progress.
    progress.value = 0
    morph.value = 0.5
    const landed = pose()
    if (!landed) throw new Error(NO_POSE_MESSAGE)
    const landedCenter = composedScreenCenter(landed, 0, live)
    const landedScale = composedVisualScale(landed, 0, live)
    const landedSizeX = flight.fullSize * landedScale.x
    const landedSizeY = flight.fullSize * landedScale.y
    const miniCenterX = flight.miniCenterX
    const miniCenterY = flight.sheetTop + flight.pillHeight / 2

    expect(landedCenter.x).toBeCloseTo(miniCenterX, 6)
    expect(landedCenter.y).toBeCloseTo(miniCenterY, 6)
    expect(landedSizeX).toBeCloseTo(flight.miniSize, 6)
    expect(landedSizeY).toBeCloseTo(flight.miniSize, 6)
  })

  test('reads rotated window geometry from the shared channels on the next frame', async () => {
    const { geometry, pose } = await renderCover()
    const atRest = pose()
    if (!atRest) throw new Error(NO_POSE_MESSAGE)

    expect(composedVisualScale(atRest, 0, geometry).x).toBeCloseTo(36 / 248, 10)

    geometry.screenWidthShared.value = 1024
    geometry.contentWidthShared.value = 1024
    const rotated = pose()
    if (!rotated) throw new Error(NO_POSE_MESSAGE)

    // The previously registered worklet reads the live shared channels, not
    // geometry captured at an earlier render; the composed visual scale lands
    // on the wide mini slot's ratio.
    const rotatedFlight = getExpandArtworkFlightFromChannels(geometry)

    expect(composedVisualScale(rotated, 0, geometry).x).toBeCloseTo(
      getMiniArtworkSize(true) / rotatedFlight.fullSize,
      10,
    )
    expect(composedVisualScale(rotated, 0, geometry).y).toBeCloseTo(
      getMiniArtworkSize(true) / rotatedFlight.fullSize,
      10,
    )
  })

  test('starts on the mini slot relative to the expanding sheet and lands on the cover slot', async () => {
    const { geometry, pose, progress } = await renderCover()

    progress.value = 0
    const rest = pose()
    if (!rest) throw new Error(NO_POSE_MESSAGE)
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const restCenter = composedScreenCenter(rest, 0, geometry)

    expect(rest.transform).toHaveLength(4)
    expect(rest.transform[2]).toHaveProperty('scaleX')
    expect(rest.transform[3]).toHaveProperty('scaleY')
    expect(restCenter.x).toBeCloseTo(flight.miniCenterX, 9)
    expect(restCenter.y).toBeCloseTo(flight.sheetTop + flight.pillHeight / 2, 9)
    expect(composedVisualScale(rest, 0, geometry).x).toBeCloseTo(
      flight.miniSize / flight.fullSize,
      9,
    )

    progress.value = 1
    expect(pose()).toEqual({
      borderRadius: RADIUSES.slider,
      opacity: 1,
      transform: [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }],
    })
  })

  test('adopts the side-by-side landscape cover frame (left of the title) from the early native frame', async () => {
    mockWindowWidth = 400
    mockWindowHeight = 800
    mockNativeFrame = { height: 390, width: 844 }
    mockFrameInsets = { bottom: 12, left: 0, right: 0, top: 0 }
    await renderCover()
    const artwork = findArtwork()
    const layerStyle = StyleSheet.flatten(artwork?.parent?.props.style)
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: getFullscreenMiddleArea({ height: 390, width: 844 }, 20, 1).height,
      width: 844,
    })

    expect(fit.layout).toBe('side')
    expect(layerStyle).toMatchObject({
      height: fit.size,
      left: fit.left,
      overflow: 'hidden',
      position: 'absolute',
      top: fit.top,
      width: fit.size,
    })
  })

  test('frames the layer on the window-derived fullscreen cover slot', async () => {
    await renderCover()
    const artwork = findArtwork()
    const layerStyle = StyleSheet.flatten(artwork?.parent?.props.style)

    // 400x800: fitted square 248, centred in the band below the 56dp header
    // zone and above the 16dp title clearance (middle area 514 → band 442).
    expect(layerStyle).toMatchObject({
      height: 248,
      left: 76,
      overflow: 'hidden',
      position: 'absolute',
      top: 153,
      width: 248,
    })
  })

  test('fades with the pill tuck at the collapsed rest', async () => {
    const { pose, progress } = await renderCover()

    await act(async () => {
      miniPillOpacitySv.value = 0.4
    })
    progress.value = 0
    expect(pose()?.opacity).toBe(0.4)

    progress.value = 0.01
    expect(pose()?.opacity).toBe(1)
  })

  test('keeps the visual cover radius at 8dp at rest and slider at fullscreen', async () => {
    const { geometry, pose, progress } = await renderCover()

    progress.value = 0
    const rest = pose()
    if (!rest) throw new Error(NO_POSE_MESSAGE)
    // The scalar local radius projects circular because the net visual scale
    // stays uniform on both axes.
    const net = composedVisualScale(rest, 0, geometry)

    expect(net.x).toBeCloseTo(net.y, 9)
    expect(rest.borderRadius * net.x).toBeCloseTo(RADIUSES.low, 10)

    progress.value = 1
    expect(pose()?.borderRadius).toBe(RADIUSES.slider)
  })

  test('a channel change after a collapse moves the cover with the new geometry', async () => {
    const { geometry, pose } = await renderCover()
    pose()
    geometry.tabBarHeightShared.value = 130
    geometry.fullScreenHeightShared.value = 900
    geometry.screenWidthShared.value = 500
    geometry.contentWidthShared.value = 500
    geometry.wideBottomInsetShared.value = 28

    const livePose = pose()

    expect(livePose).toBeDefined()
    if (!livePose) throw new Error(NO_POSE_MESSAGE)
    // The pose is derived live from the changed channels, never from inputs
    // captured when the cover mounted before the collapse.
    expect(composedVisualScale(livePose, 0, geometry).x).toBeCloseTo(
      getMiniArtworkSize(false) / getFullscreenArtworkSize(500),
      10,
    )
  })

  test('keeps Reatom atoms out of the animated style worklet closure', async () => {
    const { ctx } = await renderCover()
    const pose = worklets.at(-1) as unknown as { __closure?: unknown[] }

    // Dev Worklets freezes plain objects passed into a worklet; a Reatom computed
    // atom rides as a plain object, so freezing its `__reatom` proto leaves
    // `patch`/`actual` stale and the next transaction throws in actualize.
    expect(freezeAtomsInWorkletClosure(pose.__closure)).toEqual([])
    expect(ctx.get(isSearchChromeRetractAtom)).toBe(false)
  })

  test('drops the viewport clip for the whole queue-close flight so the cover flies visibly to the fullscreen slot', async () => {
    const geometry = createGeometry()
    const closeView = await renderCover(geometry, { isQueueSurface: true, morph: 1 })
    const clipTop = getQueueCompactSlots(geometry).clipTop
    queuePagerPageHeightSv.value = 480
    closeView.progress.value = 1

    for (const q of [0.99, 0.7, 0.4, 0.02, 0]) {
      closeView.morph.value = q
      expect(closeView.clip()).toEqual({ bottom: 0, top: 0 })
    }

    closeView.morph.value = 1
    expect(closeView.clip()).toEqual({ bottom: 800 - clipTop - 480, top: clipTop })
  })

  test('has no visibility or position gap when the queue surface flag flips at the queue-close end', async () => {
    const geometry = createGeometry()
    const surfaceView = await renderCover(geometry, { isQueueSurface: true, morph: 0 })
    surfaceView.progress.value = 1
    const surfaceClip = surfaceView.clip()
    const surfacePose = surfaceView.pose()

    const restView = await renderCover(geometry, { isQueueSurface: false, morph: 0 })
    restView.progress.value = 1
    const restClip = restView.clip()
    const restPose = restView.pose()

    expect(surfaceClip).toEqual(restClip)
    expect(surfaceClip).toEqual({ bottom: 0, top: 0 })
    expect(surfacePose).toEqual(restPose)
  })

  test('cancels the active clip top inside the layer pose so the clip gate never shifts pixels', async () => {
    const geometry = createGeometry()
    const view = await renderCover(geometry, { isQueueSurface: true, morph: 1 })
    queuePagerPageHeightSv.value = 480
    view.progress.value = 1
    const compact = getQueueCompactSlots(geometry).cover
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const activeClip = view.clip() as unknown as { top: number }
    const activePose = view.pose()
    if (!activePose) throw new Error(NO_POSE_MESSAGE)

    // The pose compensates the wrapper clip top, so the composed screen centre
    // still lands on the compact slot.
    const composed = (clipTop: number, pose: typeof activePose) => {
      const transform = pose.transform as Array<Record<string, number>>

      return {
        x: (transform[0]?.translateX ?? 0) + flight.endCenterX,
        y: clipTop + (transform[1]?.translateY ?? 0) + flight.endCenterY,
      }
    }
    const landed = composed(activeClip.top, activePose)

    expect(landed.x).toBeCloseTo(compact.left + compact.size / 2, 6)
    expect(landed.y).toBeCloseTo(compact.top + compact.size / 2, 6)

    view.morph.value = 0
    const restClip = view.clip() as unknown as { top: number }
    const restPose = view.pose()
    if (!restPose) throw new Error(NO_POSE_MESSAGE)
    const rest = composed(restClip.top, restPose)

    expect(rest.x).toBeCloseTo(flight.endCenterX, 6)
    expect(rest.y).toBeCloseTo(flight.endCenterY, 6)
  })
})

describe('<PersistentCover> wide layout', () => {
  beforeEach(() => {
    mockWindowHeight = 900
    mockWindowWidth = 1440
    mockNativeFrame = null
    mockFrameInsets = null
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('shifts the cover left with the queue panel instead of shrinking to the compact queue row', async () => {
    const geometry: ExpandFlightGeometry = {
      ...createGeometry(),
      contentWidthShared: makeMutable(1440),
      fullScreenHeightShared: makeMutable(900),
      screenWidthShared: makeMutable(1440),
    }
    const panelWidth = getWideQueuePanelWidth(1440)
    const { clip, pose, progress } = await renderCover(geometry, {
      isQueueSurface: true,
      morph: 1,
    })
    queuePagerPageHeightSv.value = 480
    progress.value = 1
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const landed = pose()
    if (!landed) throw new Error(NO_POSE_MESSAGE)

    expect(composedScreenCenter(landed, 1, geometry).x).toBeCloseTo(
      flight.endCenterX - panelWidth / 2,
      6,
    )
    expect(composedVisualScale(landed, 1, geometry)).toEqual({ x: 1, y: 1 })
    expect(clip()).toEqual({ bottom: 0, top: 0 })
  })
})

const freezeObjectInDev = (value: object) => {
  for (const [key, element] of Object.entries(value)) {
    if (!Object.getOwnPropertyDescriptor(value, key)?.configurable) continue
    Object.defineProperty(value, key, { get: () => element, set: () => undefined })
  }
  Object.preventExtensions(value)
}

const freezeAtomsInWorkletClosure = (value: unknown, seen = new Set<unknown>()): unknown[] => {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return []
  if (seen.has(value)) return []
  seen.add(value)
  if (Array.isArray(value)) return value.flatMap(item => freezeAtomsInWorkletClosure(item, seen))
  if (typeof value === 'function') {
    if (!('__workletHash' in value)) return []
    const closure = (value as { __closure?: unknown[] }).__closure ?? []
    return closure.flatMap(item => freezeAtomsInWorkletClosure(item, seen))
  }
  if ('__reatom' in value) {
    freezeObjectInDev(value)
    freezeObjectInDev((value as { __reatom: object }).__reatom)
    return [value]
  }
  if (Object.getPrototypeOf(value) !== Object.prototype) return []
  return Object.values(value).flatMap(item => freezeAtomsInWorkletClosure(item, seen))
}
