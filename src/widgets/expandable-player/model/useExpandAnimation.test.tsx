import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { AppState, type AppStateStatus, PixelRatio, Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { withTiming } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { usePersistentSharedValue } from 'shared/mocks/usePersistentSharedValue'
import {
  BAR_CIRCLE_SIZE,
  BAR_EXPANDED_ISLAND_TOP_MARGIN,
  BAR_OUTER_GAP,
  BAR_PILL_ROW_GAP,
  BAR_ROW_MIN_HEIGHT,
  BAR_SIDE_INSET_COLLAPSED,
  BAR_SIDE_INSET_EXPANDED,
  setBarCollapsed,
  TAB_BAR_ISLAND_HEIGHT,
} from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import { getContainerGeometryStyle } from '../lib/getContainerGeometryStyle'
import { MINI_BAR_RESTING_HEAL_DP } from '../lib/getHealedMiniBarRestingStyle'
import { getMiniBarStyle } from '../lib/getMiniBarStyle'
import { useExpandAnimation } from './useExpandAnimation'
import * as geometrySharedValues from './useGeometrySharedValues'

const TAB_BAR_HEIGHT = 98
const PILL_RADIUS = PLAYER_SIZES.miniPlayerHeight / 2
const EXPANDED_BOTTOM = TAB_BAR_HEIGHT - BAR_EXPANDED_ISLAND_TOP_MARGIN + BAR_PILL_ROW_GAP
const COLLAPSED_BOTTOM = TAB_BAR_HEIGHT - BAR_ROW_MIN_HEIGHT
const COLLAPSED_LEFT = BAR_SIDE_INSET_COLLAPSED + BAR_CIRCLE_SIZE + BAR_OUTER_GAP
const NO_RENDER_MESSAGE = 'useExpandAnimation did not render'

const mockedWithTiming = withTiming as jest.Mock

let mockWindowWidth = 400
let mockWindowHeight = 800

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(),
    get: () => ({ height: mockWindowHeight, scale: 2, width: mockWindowWidth }),
    removeEventListener: jest.fn(),
  },
}))

const mockListeners: Array<(state: AppStateStatus) => void> = []

beforeEach(() => {
  oneLineBarMorphDriver.reset()
  mockedWithTiming.mockClear()
  mockListeners.length = 0
  mockWindowWidth = 400
  mockWindowHeight = 800
  jest
    .spyOn(Reanimated, 'useSharedValue')
    .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event: string, listener: (state: AppStateStatus) => void) => {
      mockListeners.push(listener)
      return { remove: jest.fn() }
    })
})

afterEach(() => {
  jest.restoreAllMocks()
})

const emitState = (state: AppStateStatus) => {
  for (const listener of mockListeners) listener(state)
}

// Capture progress shared value from the hook via a component that also
// renders it as text so we can re-render and re-read after state changes
const CollapsedHarness = ({ onProgress }: { onProgress: (p: { value: number }) => void }) => {
  const { progress } = useExpandAnimation(false, TAB_BAR_HEIGHT)
  onProgress(progress)
  return <Text testID='harness'>{String(progress.value)}</Text>
}

const ExpandedHarness = ({ onProgress }: { onProgress: (p: { value: number }) => void }) => {
  const { progress } = useExpandAnimation(true, TAB_BAR_HEIGHT)
  onProgress(progress)
  return <Text testID='harness'>{String(progress.value)}</Text>
}

describe('useExpandAnimation foreground snap', () => {
  let capturedProgress: { value: number }

  const trackProgress = (p: { value: number }) => {
    capturedProgress = p
  }

  beforeEach(() => {
    capturedProgress = { value: 0 }
  })

  test('snaps progress to 0 when AppState becomes active while collapsed', async () => {
    await renderWithProviders(<CollapsedHarness onProgress={trackProgress} />)

    // Simulate a stale mid-animation value
    capturedProgress.value = 0.5

    // Clear call history from render so we only measure the snap path
    mockedWithTiming.mockClear()

    await act(async () => {
      emitState('active')
    })

    expect(capturedProgress.value).toBe(0)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('snaps progress to 1 when AppState becomes active while expanded', async () => {
    await renderWithProviders(<ExpandedHarness onProgress={trackProgress} />)

    // Simulate a stale mid-animation value
    capturedProgress.value = 0.5

    // Clear call history from render so we only measure the snap path
    mockedWithTiming.mockClear()

    await act(async () => {
      emitState('active')
    })

    expect(capturedProgress.value).toBe(1)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('does not snap on non-active state transitions', async () => {
    await renderWithProviders(<CollapsedHarness onProgress={trackProgress} />)

    capturedProgress.value = 0.5

    await act(async () => {
      emitState('background')
    })

    expect(capturedProgress.value).toBe(0.5)
  })
})

describe('useExpandAnimation restingContainerStyle', () => {
  const renderResting = async (
    barCollapsed: boolean,
  ): Promise<null | ReturnType<typeof useExpandAnimation>> => {
    let capturedResult: null | ReturnType<typeof useExpandAnimation> = null
    const ctx = createCtx()
    setBarCollapsed(ctx, barCollapsed)

    const Harness = ({
      onResult,
    }: {
      onResult: (r: ReturnType<typeof useExpandAnimation>) => void
    }) => {
      const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
      onResult(result)
      return <Text testID='harness'>{String(result.progress.value)}</Text>
    }

    await renderWithProviders(
      <Harness
        onResult={r => {
          capturedResult = r
        }}
      />,
      { ctx },
    )

    return capturedResult
  }

  test('returns the detached pill geometry when the bar is expanded', async () => {
    const result = await renderResting(false)

    expect(result).not.toBeNull()
    expect(result).toMatchObject({
      barCollapsedTop: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      barExpandedTop: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
      restingContainerStyle: {
        borderBottomLeftRadius: PILL_RADIUS,
        borderBottomRightRadius: PILL_RADIUS,
        borderTopLeftRadius: PILL_RADIUS,
        borderTopRightRadius: PILL_RADIUS,
        bottom: EXPANDED_BOTTOM,
        left: BAR_SIDE_INSET_EXPANDED,
        top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
        width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
      },
    })
  })

  test('restates the collapsed pill geometry when the bar is collapsed', async () => {
    const result = await renderResting(true)

    expect(result).not.toBeNull()
    expect(result).toMatchObject({
      miniBarRestingStyle: {
        borderRadius: TAB_BAR_ISLAND_HEIGHT / 2,
        bottom: COLLAPSED_BOTTOM,
        height: TAB_BAR_ISLAND_HEIGHT,
        right: COLLAPSED_LEFT,
        width: 400 - COLLAPSED_LEFT * 2 + MINI_BAR_RESTING_HEAL_DP,
      },
      restingContainerStyle: {
        borderBottomLeftRadius: TAB_BAR_ISLAND_HEIGHT / 2,
        borderBottomRightRadius: TAB_BAR_ISLAND_HEIGHT / 2,
        borderTopLeftRadius: TAB_BAR_ISLAND_HEIGHT / 2,
        borderTopRightRadius: TAB_BAR_ISLAND_HEIGHT / 2,
        bottom: COLLAPSED_BOTTOM,
        left: COLLAPSED_LEFT,
        top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
        width: 400 - COLLAPSED_LEFT * 2,
      },
    })
  })

  test('nudges the settled pill width so Yoga restates the landed geometry', async () => {
    // The marquee measures its box from onLayout. Reanimated applies the final
    // pill width on the UI thread without a React layout pass, so a settle
    // commit that repeats the SAME width is a no-op for Yoga and the marquee
    // keeps the PREVIOUS pose's measurement (inverted scrolling: collapsed
    // measures the expanded box and vice versa). The resting width therefore
    // carries a bounded offset of at least one PHYSICAL pixel — the same
    // "defeat the no-diff skip" trick as the Issue #63 heal tick — so the
    // commit differs from the shadow-tree value and Yoga re-lays the pill (and
    // its marquee box) out. Sub-pixel offsets (the old 0.01dp) rounded away.
    const animatedWidth = (barCollapsed: boolean) =>
      getMiniBarStyle({
        barProgress: barCollapsed ? 1 : 0,
        contentWidth: mockWindowWidth,
        fullScreenHeight: mockWindowHeight,
        screenWidth: mockWindowWidth,
        tabBarHeight: TAB_BAR_HEIGHT,
        wideBottomInset: 0,
      }).width

    const expanded = await renderResting(false)
    const collapsed = await renderResting(true)
    if (!expanded || !collapsed) throw new Error(NO_RENDER_MESSAGE)

    const expandedDelta = expanded.miniBarRestingStyle.width - animatedWidth(false)
    const collapsedDelta = collapsed.miniBarRestingStyle.width - animatedWidth(true)

    expect(expandedDelta).toBeCloseTo(-MINI_BAR_RESTING_HEAL_DP, 5)
    expect(collapsedDelta).toBeCloseTo(MINI_BAR_RESTING_HEAL_DP, 5)
    // At least one full physical pixel, yet still sub-visual.
    expect(Math.abs(collapsedDelta) * PixelRatio.get()).toBeGreaterThanOrEqual(1)
    expect(Math.abs(collapsedDelta) * PixelRatio.get()).toBeLessThan(2)
  })
})

describe('useExpandAnimation bar-morph resting commit', () => {
  const defaultWithTimingImpl = mockedWithTiming.getMockImplementation() as (
    toValue: number,
    config: unknown,
    callback?: (finished: boolean) => void,
  ) => number

  afterEach(() => {
    mockedWithTiming.mockImplementation(defaultWithTimingImpl)
  })

  // The pill is positioned inside a natively centred column, so its style
  // carries the column-relative `right`; the container stays screen-relative.
  const COLLAPSED_PILL = {
    bottom: COLLAPSED_BOTTOM,
    right: COLLAPSED_LEFT,
    width: 400 - COLLAPSED_LEFT * 2 + MINI_BAR_RESTING_HEAL_DP,
  }
  const EXPANDED_PILL = {
    bottom: EXPANDED_BOTTOM,
    right: BAR_SIDE_INSET_EXPANDED,
    width: 400 - BAR_SIDE_INSET_EXPANDED * 2 - MINI_BAR_RESTING_HEAL_DP,
  }
  const COLLAPSED_CONTAINER = {
    bottom: COLLAPSED_BOTTOM,
    left: COLLAPSED_LEFT,
    width: 400 - COLLAPSED_LEFT * 2,
  }
  const EXPANDED_CONTAINER = {
    bottom: EXPANDED_BOTTOM,
    left: BAR_SIDE_INSET_EXPANDED,
    width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
  }

  const renderBarFlip = async (initialBarCollapsed: boolean) => {
    const renders: Array<ReturnType<typeof useExpandAnimation>> = []
    const ctx = createCtx()
    setBarCollapsed(ctx, initialBarCollapsed)

    const Harness = () => {
      const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
      renders.push(result)
      return <Text testID='harness'>{String(result.progress.value)}</Text>
    }

    const { rerender } = await renderWithProviders(<Harness />, { ctx })
    const flipRenderIndex = renders.length
    await act(async () => {
      setBarCollapsed(ctx, !initialBarCollapsed)
    })
    await rerender(<Harness />)

    return { flipRender: renders[flipRenderIndex], renders }
  }

  test('keeps the start resting geometry while the bar morph is in flight', async () => {
    const { flipRender, renders } = await renderBarFlip(true)

    // Mid-morph the resting style is only a fallback for the frame before the
    // animated layer asserts: it must carry the START geometry, never the
    // destination (that paints the pill at the target a frame early).
    expect(flipRender.miniBarRestingStyle).toMatchObject(COLLAPSED_PILL)
    expect(flipRender.restingContainerStyle).toMatchObject(COLLAPSED_CONTAINER)

    await act(async () => {
      advanceMorphFrames()
    })

    const settledRender = renders[renders.length - 1]
    expect(settledRender.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
    expect(settledRender.restingContainerStyle).toMatchObject(EXPANDED_CONTAINER)
  })

  test('commits the destination resting geometry when the bar morph settles', async () => {
    const { renders } = await renderBarFlip(false)

    await act(async () => {
      advanceMorphFrames()
    })

    const settledRender = renders[renders.length - 1]
    expect(settledRender.miniBarRestingStyle).toMatchObject(COLLAPSED_PILL)
    expect(settledRender.restingContainerStyle).toMatchObject(COLLAPSED_CONTAINER)
  })
})

describe('useExpandAnimation expand-morph resting commit', () => {
  const defaultWithTimingImpl = mockedWithTiming.getMockImplementation() as (
    toValue: number,
    config: unknown,
    callback?: (finished: boolean) => void,
  ) => number

  afterEach(() => {
    mockedWithTiming.mockImplementation(defaultWithTimingImpl)
  })

  const EXPANDED_PILL = {
    bottom: EXPANDED_BOTTOM,
    right: BAR_SIDE_INSET_EXPANDED,
    width: 400 - BAR_SIDE_INSET_EXPANDED * 2 - MINI_BAR_RESTING_HEAL_DP,
  }
  const EXPANDED_CONTAINER = {
    bottom: EXPANDED_BOTTOM,
    left: BAR_SIDE_INSET_EXPANDED,
    width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
  }
  const FULLSCREEN_RESTING = {
    bottom: 0,
    left: 0,
    top: 0,
    width: 400,
  }

  const renderExpandFlip = async (initialExpanded: boolean) => {
    const completions: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') completions.push(callback)
      return toValue
    })

    const renders: Array<ReturnType<typeof useExpandAnimation>> = []
    const Harness = ({ expanded }: { expanded: boolean }) => {
      const result = useExpandAnimation(expanded, TAB_BAR_HEIGHT)
      renders.push(result)
      return <Text testID='harness'>{String(result.progress.value)}</Text>
    }

    const { rerender } = await renderWithProviders(<Harness expanded={initialExpanded} />)
    const flipRenderIndex = renders.length
    await act(async () => {
      await rerender(<Harness expanded={!initialExpanded} />)
    })

    return { completions, flipRender: renders[flipRenderIndex], renders }
  }

  test('keeps the mini resting geometry while the expand morph is in flight', async () => {
    const { completions, flipRender, renders } = await renderExpandFlip(false)

    // Committing the fullscreen geometry on the expand flip made the container
    // jump to full size in one frame on native; the resting style must still
    // carry the START geometry the animated layer is morphing away from.
    expect(flipRender.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
    expect(flipRender.restingContainerStyle).toMatchObject(EXPANDED_CONTAINER)
    // The geometry guard still needs both settled mini tops during the morph.
    expect(flipRender.barCollapsedTop).toEqual(expect.any(Number))
    expect(flipRender.barExpandedTop).toEqual(expect.any(Number))

    await act(async () => {
      completions[0](true)
    })

    const settledRender = renders[renders.length - 1]
    expect(settledRender.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
    expect(settledRender.restingContainerStyle).toMatchObject(FULLSCREEN_RESTING)
  })

  test('keeps the fullscreen resting geometry while the collapse morph is in flight', async () => {
    const { completions, flipRender, renders } = await renderExpandFlip(true)

    // The start geometry is the fullscreen sheet: itself correct for the frames
    // before the animated layer asserts, so no frame paints the destination.
    expect(flipRender.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
    expect(flipRender.restingContainerStyle).toMatchObject(FULLSCREEN_RESTING)

    await act(async () => {
      completions[0](true)
    })

    const settledRender = renders[renders.length - 1]
    expect(settledRender.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
    expect(settledRender.restingContainerStyle).toMatchObject(EXPANDED_CONTAINER)
  })
})

describe('useExpandAnimation first committed frame', () => {
  test('starts the pill and container at the resting geometry', async () => {
    const captured: { current: null | ReturnType<typeof useExpandAnimation> } = {
      current: null,
    }

    const Harness = ({
      onResult,
    }: {
      onResult: (result: ReturnType<typeof useExpandAnimation>) => void
    }) => {
      const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
      onResult(result)
      return <Text testID='harness'>{String(result.progress.value)}</Text>
    }

    await renderWithProviders(
      <Harness
        onResult={result => {
          captured.current = result
        }}
      />,
    )
    const result = captured.current
    if (!result) throw new Error(NO_RENDER_MESSAGE)

    // No frame may paint the pill anywhere but its resting spot: the animated
    // layer's very first values must already agree with the React resting layer.
    const restingTop = 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight
    const containerStyle = result.containerStyle as unknown as {
      bottom: number
      left: number
      opacity: number
      top: number
      width: number
    }

    // The heal channels add a one-physical-pixel width offset to the pill's
    // committed geometry, so compare the geometry within that tolerance rather
    // than exactly.
    const {
      bottom: restingBottom,
      width: restingWidth,
      ...restingGeometry
    } = result.miniBarRestingStyle
    expect(result.miniBarStyle).toMatchObject(restingGeometry)
    const animatedPill = result.miniBarStyle as unknown as { bottom: number; width: number }
    expect(animatedPill.bottom).toBeCloseTo(restingBottom, 1)
    expect(Math.abs(animatedPill.width - restingWidth)).toBeCloseTo(MINI_BAR_RESTING_HEAL_DP, 5)
    expect(containerStyle).toMatchObject({
      bottom: EXPANDED_BOTTOM,
      left: BAR_SIDE_INSET_EXPANDED,
      width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
    })
    // Regression: the collapsed container is a solid `surface` rectangle sitting
    // exactly under the translucent mini pill, so the pill's BlurView only saw a
    // solid layer and the "glass" looked opaque. At rest the container must be
    // fully transparent; the mini player is the only paint over the page.
    expect(containerStyle.opacity).toBe(0)
    expect(containerStyle.top).toBeCloseTo(restingTop, 1)
  })
})

describe('useExpandAnimation container visibility', () => {
  const renderContainerOpacity = async (expanded: boolean, progressValue = 0) => {
    const captured: { current: null | ReturnType<typeof useExpandAnimation> } = { current: null }

    const Harness = ({
      onCapture,
      revision,
    }: {
      onCapture: (result: ReturnType<typeof useExpandAnimation>) => void
      revision: number
    }) => {
      const result = useExpandAnimation(expanded, TAB_BAR_HEIGHT)
      onCapture(result)
      return <Text testID='harness'>{String(revision)}</Text>
    }

    const renderHarness = (revision: number) => (
      <Harness
        revision={revision}
        onCapture={result => {
          captured.current = result
        }}
      />
    )

    const { rerender } = await renderWithProviders(renderHarness(0))
    const result = captured.current
    if (!result) throw new Error(NO_RENDER_MESSAGE)

    // The animated style is evaluated at render time in the reanimated mock, so
    // a shared-value write only becomes observable on the next render.
    await act(async () => {
      result.progress.value = progressValue
    })
    await rerender(renderHarness(1))

    const observed = captured.current
    if (!observed) throw new Error('useExpandAnimation did not re-render')

    return (observed.containerStyle as unknown as { opacity: number }).opacity
  }

  test('keeps the collapsed container transparent so the pill glass shows the page', async () => {
    expect(await renderContainerOpacity(false)).toBe(0)
  })

  test('hides the container as soon as a collapse reaches progress 0, before the JS commit', async () => {
    expect(await renderContainerOpacity(true, 0)).toBe(0)
  })

  // Regression for 24edb98: the expanded channel was wired inverted, so expanding
  // took the crossfade ramp (a transparent hole on the tap/flick) and collapsing
  // took the binary rule (undoing 109c1bc).
  test('keeps the expanding container binary at the first animated frame', async () => {
    expect(await renderContainerOpacity(true, 0.05)).toBe(1)
  })

  test('keeps the collapsing container opaque from the first animated frame', async () => {
    expect(await renderContainerOpacity(false, 0.05)).toBe(1)
  })
})

describe('useExpandAnimation geometry heal channel', () => {
  const pillBottom = (result: ReturnType<typeof useExpandAnimation>) =>
    (result.miniBarStyle as unknown as { bottom: number }).bottom

  test('re-derives the mini pill geometry when the heal tick advances', async () => {
    const renders: Array<ReturnType<typeof useExpandAnimation>> = []

    const Harness = ({ revision }: { revision: number }) => {
      const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
      renders.push(result)

      return <Text testID='harness'>{String(revision)}</Text>
    }

    const { rerender } = await renderWithProviders(<Harness revision={0} />)
    const initial = renders[renders.length - 1]
    const initialBottom = pillBottom(initial)

    // The tick write forces the worklet to re-run; a plain re-render is used to
    // read the re-derived style (the reanimated mock evaluates animated styles
    // on the JS thread at render time).
    await act(async () => {
      initial.forceGeometryReapply()
    })
    await rerender(<Harness revision={1} />)
    const healedBottom = pillBottom(renders[renders.length - 1])

    // Advancing the tick flips the sub-pixel re-apply offset. Without the pill
    // reading the tick the value would be identical and the native apply would
    // be skipped, dropping the post-measurement 80→102dp correction.
    expect(healedBottom).not.toBe(initialBottom)
    expect(healedBottom).toBeCloseTo(initialBottom - 0.02, 5)
  })
})

describe('useExpandAnimation window rotation', () => {
  test('keeps the portrait pill width through a rotation', async () => {
    // The pre-paint channels are the persistent shared values the geometry hook
    // creates for the worklets; the assertion reads them at their source instead
    // of widening the hook's public result for tests.
    const geometrySpy = jest.spyOn(geometrySharedValues, 'useGeometrySharedValues')
    const renders: Array<ReturnType<typeof useExpandAnimation>> = []

    const Harness = () => {
      const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
      renders.push(result)

      return <Text testID='harness'>{String(result.progress.value)}</Text>
    }

    mockWindowWidth = 390
    mockWindowHeight = 844
    const { rerender } = await renderWithProviders(<Harness />)
    // The committed resting layer is the render-time surface: it carries the
    // frozen portrait geometry in this commit.
    const restingPillWidth = (render: ReturnType<typeof useExpandAnimation>) =>
      render.miniBarRestingStyle.width
    const restingContainerWidth = (render: ReturnType<typeof useExpandAnimation>) =>
      render.restingContainerStyle.width
    const portraitWidth = 390 - BAR_SIDE_INSET_EXPANDED * 2

    expect(portraitWidth).toBe(340)
    // The pill's committed width carries the one-physical-pixel heal offset
    // (sub-visual, density-safe); the container is not part of the marquee
    // measurement path and stays exact.
    expect(restingPillWidth(renders[renders.length - 1])).toBeCloseTo(
      portraitWidth - MINI_BAR_RESTING_HEAL_DP,
      5,
    )
    expect(restingContainerWidth(renders[renders.length - 1])).toBe(portraitWidth)

    mockWindowWidth = 844
    mockWindowHeight = 390
    await act(async () => {
      rerender(<Harness />)
    })

    // The compact pill is sized from the layout base (the short side), so a
    // rotation moves it without resizing it — no JS-derived width can lag the
    // native relayout. The LIVE window still feeds the centring offset and the
    // fullscreen sheet.
    const rotated = renders[renders.length - 1]

    expect(restingPillWidth(rotated)).toBe(restingPillWidth(renders[0]))
    expect(restingContainerWidth(rotated)).toBe(portraitWidth)
    // The pill sits in the natively centred column: its style carries only the
    // 25dp inner inset, never the live 227dp column offset. The column itself
    // (full-width layer + maxWidth) is what Yoga re-centres on rotation.
    expect(rotated.miniBarRestingStyle.right).toBe(BAR_SIDE_INSET_EXPANDED)
    expect(rotated.miniBarRestingStyle).not.toHaveProperty('left')

    const rotatedChannels = geometrySpy.mock.results.at(-1)?.value
    const rotatedTick = geometrySpy.mock.calls.at(-1)?.[0].geometryReapplyTick

    expect(rotatedChannels?.screenWidthShared.value).toBe(844)
    expect(rotatedChannels?.fullScreenHeightShared.value).toBe(390)
    expect(rotatedChannels?.contentWidthShared.value).toBe(390)
    // A live-dimension change still bumps the heal tick in the same layout
    // effect, so cached no-diff worklets re-derive the re-centred geometry.
    expect(rotatedTick?.value).toBe(1)
  })
})

describe('getContainerGeometryStyle (expand interpolation)', () => {
  const geometry = (barProgress: number, progress: number) =>
    getContainerGeometryStyle({
      barProgress,
      fullScreenHeight: 800,
      progress,
      screenWidth: 400,
      tabBarHeight: TAB_BAR_HEIGHT,
      wideBottomInset: 0,
    })

  test('starts from the expanded resting pill', () => {
    expect(geometry(0, 0)).toEqual({
      borderBottomLeftRadius: PILL_RADIUS,
      borderBottomRightRadius: PILL_RADIUS,
      borderTopLeftRadius: PILL_RADIUS,
      borderTopRightRadius: PILL_RADIUS,
      bottom: EXPANDED_BOTTOM,
      left: BAR_SIDE_INSET_EXPANDED,
      top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
      width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
    })
  })

  test('starts from the collapsed resting pill', () => {
    expect(geometry(1, 0)).toEqual({
      borderBottomLeftRadius: TAB_BAR_ISLAND_HEIGHT / 2,
      borderBottomRightRadius: TAB_BAR_ISLAND_HEIGHT / 2,
      borderTopLeftRadius: TAB_BAR_ISLAND_HEIGHT / 2,
      borderTopRightRadius: TAB_BAR_ISLAND_HEIGHT / 2,
      bottom: COLLAPSED_BOTTOM,
      left: COLLAPSED_LEFT,
      top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      width: 400 - COLLAPSED_LEFT * 2,
    })
  })

  test('interpolates upward from the collapsed pill when expanding', () => {
    const style = geometry(1, 0.5)

    expect(style.bottom).toBe(COLLAPSED_BOTTOM / 2)
    expect(style.left).toBe(COLLAPSED_LEFT / 2)
    expect(style.top).toBe((800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT) / 2)
    expect(style.width).toBe(400 - COLLAPSED_LEFT)
    expect(style.borderTopLeftRadius).toBe(TAB_BAR_ISLAND_HEIGHT / 4)
  })

  test('interpolates upward from the expanded pill when expanding', () => {
    const style = geometry(0, 0.5)

    expect(style.bottom).toBe(EXPANDED_BOTTOM / 2)
    expect(style.left).toBe(BAR_SIDE_INSET_EXPANDED / 2)
    expect(style.top).toBe((800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight) / 2)
    expect(style.width).toBe(400 - BAR_SIDE_INSET_EXPANDED)
    expect(style.borderTopLeftRadius).toBe(PILL_RADIUS / 2)
  })

  test('reaches fullscreen regardless of the resting bar state', () => {
    const expected = {
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      bottom: 0,
      left: 0,
      top: 0,
      width: 400,
    }

    expect(geometry(0, 1)).toEqual(expected)
    expect(geometry(1, 1)).toEqual(expected)
  })
})
