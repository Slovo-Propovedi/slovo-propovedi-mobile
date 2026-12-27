import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import {
  keyboardBottomInsetSv,
  setKeyboardLiftSuppressed,
  WIDE_MINI_PLAYER_MAX_WIDTH,
} from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../lib/getMiniPlayerGeometry'
import { useGeometryAnimatedStyles } from './useGeometryAnimatedStyles'

const COMPACT_WIDTH = 390
const WIDE_WIDTH = 1024
const WINDOW_HEIGHT = 800
const TAB_BAR_HEIGHT = 98
const WIDE_BOTTOM_INSET = 20
// Compact pill is sized from the frozen layout base (the short side).
const CONTENT_WIDTH = COMPACT_WIDTH
// Layout base once the wide window has committed: the short side of 1024×800.
const WIDE_LAYOUT_BASE = WINDOW_HEIGHT

interface HarnessControls {
  geometryReapplyTick: SharedValue<number>
  progress: SharedValue<number>
}

type StyleWorklet = () => Record<string, unknown>

interface WindowChannels {
  contentWidthShared: SharedValue<number>
  fullScreenHeightShared: SharedValue<number>
  screenWidthShared: SharedValue<number>
}

const worklets: StyleWorklet[] = []
const channelsRef: { current: null | WindowChannels } = { current: null }
const controlsRef: { current: HarnessControls | null } = { current: null }

const Harness = ({
  initialHeight,
  initialWidth,
  onChannels,
  onControls,
}: {
  initialHeight: number
  initialWidth: number
  onChannels: (channels: WindowChannels) => void
  onControls: (controls: HarnessControls) => void
}) => {
  const barProgress = useSharedValue(1)
  const contentWidthShared = useSharedValue(CONTENT_WIDTH)
  const fontScaleShared = useSharedValue(1)
  const fullScreenHeightShared = useSharedValue(initialHeight)
  const geometryReapplyTick = useSharedValue(0)
  const progress = useSharedValue(0)
  const screenWidthShared = useSharedValue(initialWidth)
  const tabBarHeightShared = useSharedValue(TAB_BAR_HEIGHT)
  const wideBottomInsetShared = useSharedValue(WIDE_BOTTOM_INSET)

  useGeometryAnimatedStyles({
    flightGeometry: {
      barProgress,
      contentWidthShared,
      fontScaleShared,
      forceWide: false,
      fullScreenHeightShared,
      leftInsetShared: useSharedValue(0),
      nonTouch: false,
      rightInsetShared: useSharedValue(0),
      screenWidthShared,
      tabBarHeightShared,
      topInsetShared: useSharedValue(0),
      wideBottomInsetShared,
    },
    geometryReapplyTick,
    progress,
  })
  onChannels({ contentWidthShared, fullScreenHeightShared, screenWidthShared })
  onControls({ geometryReapplyTick, progress })

  return <Text>harness</Text>
}

const readChannels = (): null | WindowChannels => channelsRef.current
const readControls = (): HarnessControls | null => controlsRef.current

const renderHarness = async (initialWidth: number, initialHeight: number) => {
  worklets.length = 0
  channelsRef.current = null

  controlsRef.current = null
  await render(
    <Harness
      initialWidth={initialWidth}
      initialHeight={initialHeight}
      onChannels={channels => {
        channelsRef.current = channels
      }}
      onControls={controls => {
        controlsRef.current = controls
      }}
    />,
  )

  const channels = readChannels()
  const controls = readControls()
  if (!channels || !controls) throw new Error('window channels were not exposed')
  // Registration order: container transform, flight glass transform, pill layout.
  if (worklets.length < 3) throw new Error('all animated styles were not registered')

  return {
    channels,
    containerWorklet: worklets[0],
    controls,
    flightGlassWorklet: worklets[1],
    miniBarWorklet: worklets[2],
  }
}

const mini = (style: Record<string, unknown>) =>
  style as unknown as { bottom: number; height: number; width: number }
const containerTransform = (style: Record<string, unknown>) =>
  style.transform as unknown as Array<Record<string, number>>

describe('useGeometryAnimatedStyles wide-layout self-derivation', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: StyleWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('flips the wide pose from the shared window channels without a re-render', async () => {
    const { channels, miniBarWorklet } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)

    // Compact at mount.
    expect(mini(miniBarWorklet()).height).toBe(PLAYER_SIZES.miniPlayerHeight)

    // A layout flip writes the pre-paint window channels without a React commit.
    channels.screenWidthShared.value = WIDE_WIDTH
    channels.fullScreenHeightShared.value = WINDOW_HEIGHT

    // The pose flips on the next worklet evaluation: the flag is derived from
    // the channels, not captured from a stale React render.
    expect(mini(miniBarWorklet()).height).toBe(PLAYER_SIZES.wideMiniPlayerHeight)

    // The pill is still sized from the frozen layout base until that channel
    // catches up on the same commit — a rotation must never resize it.
    expect(mini(miniBarWorklet()).width).toBe(CONTENT_WIDTH)

    channels.contentWidthShared.value = WIDE_LAYOUT_BASE

    expect(mini(miniBarWorklet()).width).toBe(WIDE_MINI_PLAYER_MAX_WIDTH)
  })

  test('returns to the compact geometry from the shared window channels without a re-render', async () => {
    // Wide at mount: the worklet derives it from the channels, no React flag.
    const { channels, miniBarWorklet } = await renderHarness(WIDE_WIDTH, WINDOW_HEIGHT)

    expect(mini(miniBarWorklet()).height).toBe(PLAYER_SIZES.wideMiniPlayerHeight)

    channels.screenWidthShared.value = COMPACT_WIDTH
    channels.fullScreenHeightShared.value = WINDOW_HEIGHT

    const compact = mini(miniBarWorklet())

    expect(compact.height).toBe(PLAYER_SIZES.miniPlayerHeight)
    expect(compact.width).toBeLessThan(WIDE_MINI_PLAYER_MAX_WIDTH)
  })
})

describe('useGeometryAnimatedStyles container transform', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: StyleWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    keyboardBottomInsetSv.value = 0
    setKeyboardLiftSuppressed(false)
    jest.restoreAllMocks()
  })

  const restingTop = () =>
    getMiniPlayerGeometry({
      barProgress: 1,
      contentWidth: CONTENT_WIDTH,
      fullScreenHeight: WINDOW_HEIGHT,
      isWideLayout: false,
      screenWidth: COMPACT_WIDTH,
      tabBarHeight: TAB_BAR_HEIGHT,
      wideBottomInset: WIDE_BOTTOM_INSET,
    }).top

  test('folds the keyboard lift into the transform translateY only while collapsed', async () => {
    const { containerWorklet, controls } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)
    const baseTranslateY = restingTop()

    keyboardBottomInsetSv.value = 200
    const collapsed = containerTransform(containerWorklet())

    expect(collapsed[1].translateY).toBeCloseTo(baseTranslateY - 200, 9)
    expect(collapsed.some(entry => 'scaleX' in entry)).toBe(true)
    expect(collapsed.some(entry => 'scaleY' in entry)).toBe(true)

    controls.progress.value = 1
    const expanded = containerTransform(containerWorklet())

    expect(expanded).toEqual([{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }])
  })

  test('respects the keyboard lift suppression at the collapsed rest', async () => {
    const { containerWorklet } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)

    keyboardBottomInsetSv.value = 200
    setKeyboardLiftSuppressed(true)

    expect(containerTransform(containerWorklet())[1].translateY).toBeCloseTo(restingTop(), 9)
  })

  test('re-runs on the heal tick without adding a reapply offset to the transform', async () => {
    const { containerWorklet, controls } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)
    const before = containerTransform(containerWorklet())

    controls.geometryReapplyTick.value = 1
    const after = containerTransform(containerWorklet())

    expect(after).toEqual(before)
  })

  test('keeps the mini pill layout-based heal reapply offset', async () => {
    const { controls, miniBarWorklet } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)
    const before = mini(miniBarWorklet()).bottom

    controls.geometryReapplyTick.value = 1

    expect(mini(miniBarWorklet()).bottom).toBeCloseTo(before - 0.02, 9)
  })
})

describe('useGeometryAnimatedStyles flight glass transform', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: StyleWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    keyboardBottomInsetSv.value = 0
    setKeyboardLiftSuppressed(false)
    jest.restoreAllMocks()
  })

  test('registers the flight glass transform from the same worklet source as the container', async () => {
    const { containerWorklet, flightGlassWorklet } = await renderHarness(
      COMPACT_WIDTH,
      WINDOW_HEIGHT,
    )
    const containerStyle = containerWorklet()
    const glass = flightGlassWorklet()

    expect(worklets.length).toBeGreaterThanOrEqual(3)
    expect(containerTransform(containerStyle).some(entry => 'scaleX' in entry)).toBe(true)
    expect(containerTransform(glass)).toEqual(containerTransform(containerStyle))
    // The glass layer is transform-only: no per-frame layout props remain.
    expect(glass).not.toHaveProperty('top')
    expect(glass).not.toHaveProperty('left')
    expect(glass).not.toHaveProperty('width')
    expect(glass).not.toHaveProperty('bottom')
    expect(glass).not.toHaveProperty('borderTopLeftRadius')
  })

  test('folds the keyboard lift into the flight glass transform while collapsed', async () => {
    const { containerWorklet, controls, flightGlassWorklet } = await renderHarness(
      COMPACT_WIDTH,
      WINDOW_HEIGHT,
    )
    const baseGlassY = containerTransform(flightGlassWorklet())[1].translateY

    keyboardBottomInsetSv.value = 200
    const liftedGlassY = containerTransform(flightGlassWorklet())[1].translateY

    expect(liftedGlassY).toBeCloseTo(baseGlassY - 200, 9)
    expect(containerTransform(containerWorklet())[1].translateY).toBeCloseTo(baseGlassY - 200, 9)

    controls.progress.value = 0.4
    expect(containerTransform(flightGlassWorklet())[1].translateY).not.toBeCloseTo(liftedGlassY, 9)
  })

  test('re-runs the flight glass transform on the heal tick with no reapply offset', async () => {
    const { controls, flightGlassWorklet } = await renderHarness(COMPACT_WIDTH, WINDOW_HEIGHT)
    const before = containerTransform(flightGlassWorklet())

    controls.geometryReapplyTick.value = 1

    expect(containerTransform(flightGlassWorklet())).toEqual(before)
  })
})
