import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { useAtomMorphDriver } from 'shared/lib/hooks/useAtomMorphDriver'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { setBarCollapsed } from 'shared/ui/layout'
import { LightTheme } from 'shared/ui/theme'
import { getMiniBarStyle } from '../../lib/getMiniBarStyle'
import { getMiniPillColumnInset } from '../../lib/getMiniPlayerGeometry'
import { getRestingGlassStyle } from '../../lib/getRestingGlassStyle'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { BlurGlassLayer } from './BlurGlassLayer'
import { createStyles } from './styles'

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View } = jest.requireActual('react-native')

  return {
    ...actual,
    GlassSurface: () => <View testID='blur-glass-surface' />,
    usePageBlurTarget: () => null,
  }
})

jest.mock('../../lib/useMiniPillShiftTranslateY', () => ({
  useMiniPillShiftTranslateY: () => ({ value: 0 }),
}))

const WIDTH = 400
const HEIGHT = 800
const TAB_BAR_HEIGHT = 98
const WIDE_BOTTOM_INSET = 20

interface CapturedReaction {
  prepare: () => unknown
  react: Reaction
}

type Reaction = (current: unknown, previous?: unknown) => void

interface Rect {
  height: number
  left: number
  top: number
  width: number
}

type StyleWorklet = () => Record<string, unknown>

const worklets: StyleWorklet[] = []
const reactions: CapturedReaction[] = []

const mapGeometry = (barProgress: SharedValue<number>): ExpandFlightGeometry => ({
  barProgress,
  contentWidthShared: makeMutable(WIDTH),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(HEIGHT),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(WIDTH),
  tabBarHeightShared: makeMutable(TAB_BAR_HEIGHT),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(WIDE_BOTTOM_INSET),
})

const restingGlassAt = (barCollapsed: boolean) =>
  getRestingGlassStyle({
    barCollapsed,
    contentWidth: WIDTH,
    expanded: false,
    fullScreenHeight: HEIGHT,
    isWideLayout: false,
    screenWidth: WIDTH,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: WIDE_BOTTOM_INSET,
  })

// Screen-space rect the mini pill CONTENT is drawn at (its own animated layout style).
const contentRectAt = (barProgress: number): Rect => {
  const style = getMiniBarStyle({
    barProgress,
    contentWidth: WIDTH,
    fullScreenHeight: HEIGHT,
    isWideLayout: false,
    screenWidth: WIDTH,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: WIDE_BOTTOM_INSET,
  })
  const columnInset = getMiniPillColumnInset(WIDTH, WIDTH)

  return {
    height: style.height,
    left: style.right + columnInset,
    top: HEIGHT - style.bottom - style.height,
    width: style.width,
  }
}

// Effective layout of the blur glass: native animated worklets win over the
// committed shadow-tree style (last-wins per key).
const glassLayoutAt = (
  committed: Record<string, unknown>,
  geometry: ExpandFlightGeometry,
  barProgress: number,
) => {
  geometry.barProgress.value = barProgress
  const effective: Record<string, unknown> = { ...committed }
  let transform: Array<Record<string, number>> = []
  for (const worklet of worklets) {
    const { transform: workletTransform, ...rest } = worklet()
    Object.assign(effective, rest)
    if (Array.isArray(workletTransform)) transform = workletTransform
  }

  return { effective, transform }
}

// Screen-space rect of the blur glass after composing its static layout with
// the compositor transform (transform origin: top left, translate in screen dp).
const glassRectAt = (
  committed: Record<string, unknown>,
  geometry: ExpandFlightGeometry,
  barProgress: number,
): Rect => {
  const { effective, transform } = glassLayoutAt(committed, geometry, barProgress)
  let translateX = 0
  let translateY = 0
  let scaleX = 1
  let scaleY = 1
  for (const entry of transform) {
    if (typeof entry.translateX === 'number') translateX = entry.translateX
    if (typeof entry.translateY === 'number') translateY = entry.translateY
    if (typeof entry.scaleX === 'number') scaleX = entry.scaleX
    if (typeof entry.scaleY === 'number') scaleY = entry.scaleY
  }
  const width = effective.width as number
  const height = effective.height as number

  return {
    height: height * scaleY,
    left: (effective.left as number) + translateX,
    top: (effective.top as number) + translateY,
    width: width * scaleX,
  }
}

const assertRect = (actual: Rect, expected: Rect) => {
  expect(actual.left).toBeCloseTo(expected.left, 6)
  expect(actual.top).toBeCloseTo(expected.top, 6)
  expect(actual.width).toBeCloseTo(expected.width, 6)
  expect(actual.height).toBeCloseTo(expected.height, 6)
}

const renderLayer = async (
  geometry: ExpandFlightGeometry,
  restingGlassStyle: ReturnType<typeof restingGlassAt>,
  progress: SharedValue<number> = makeMutable(0),
) =>
  renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <BlurGlassLayer
        isLight
        progress={progress}
        blurOpacityStyle={{}}
        tabBarHeight={TAB_BAR_HEIGHT}
        styles={createStyles(LightTheme)}
        restingGlassStyle={restingGlassStyle}
      />
    </ExpandFlightProvider>,
  )

describe('<BlurGlassLayer> bar-morph substrate tracking', () => {
  beforeEach(() => {
    worklets.length = 0
    reactions.length = 0
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
    jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      prepare: () => unknown,
      react: Reaction,
    ) => {
      reactions.push({ prepare, react })
    }) as unknown as typeof Reanimated.useAnimatedReaction)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test.each([
    [0, 0.25, 0.5, 0.75, 1],
    [1, 0.75, 0.5, 0.25, 0],
  ])('tucks/untucks with the content on every sampled frame: %p', async (...frames) => {
    const startsCollapsed = frames[0] === 1
    // While the morph is in flight React still holds the START pose's resting
    // layout (the settled flag commits the target only at completion).
    const committed = restingGlassAt(startsCollapsed)
    const geometry = mapGeometry(makeMutable(frames[0]))
    await renderLayer(geometry, committed)

    for (const frame of frames)
      assertRect(glassRectAt(committed, geometry, frame), contentRectAt(frame))

    const glassDeltas = frames.slice(1).map((frame, index) => {
      const previous = glassRectAt(committed, geometry, frames[index])
      const current = glassRectAt(committed, geometry, frame)

      return {
        dw: current.width - previous.width,
        dx: current.left - previous.left,
        dy: current.top - previous.top,
      }
    })
    const contentDeltas = frames.slice(1).map((frame, index) => {
      const previous = contentRectAt(frames[index])
      const current = contentRectAt(frame)

      return {
        dw: current.width - previous.width,
        dx: current.left - previous.left,
        dy: current.top - previous.top,
      }
    })
    for (const [index, delta] of glassDeltas.entries()) {
      expect(delta.dx).toBeCloseTo(contentDeltas[index].dx, 6)
      expect(delta.dy).toBeCloseTo(contentDeltas[index].dy, 6)
      expect(delta.dw).toBeCloseTo(contentDeltas[index].dw, 6)
    }
  })

  test('moves the morph on a compositor transform only — no per-frame layout or radius props', async () => {
    const committed = restingGlassAt(false)
    const geometry = mapGeometry(makeMutable(0))
    await renderLayer(geometry, committed)

    const frames = [0, 0.25, 0.5, 0.75, 1]
    const outputsAt = (barProgress: number) => {
      geometry.barProgress.value = barProgress

      return worklets.map(worklet => worklet())
    }
    const firstFrame = outputsAt(frames[0])
    const movingWorklets = firstFrame
      .map((style, index) => ({
        later: frames.slice(1).map(frame => outputsAt(frame)[index]),
        style,
      }))
      .filter(({ later, style }) =>
        later.some(other => JSON.stringify(other) !== JSON.stringify(style)),
      )

    expect(movingWorklets.length).toBeGreaterThan(0)
    for (const { style } of movingWorklets)
      // Per-frame output is the transform matrix only; layout props and corner
      // radii must stay on the static base (layout + outline invalidation cost).
      expect(Object.keys(style)).toEqual(['transform'])

    // The static base layout stays the committed resting rect on every frame.
    for (const frame of frames) {
      const { effective } = glassLayoutAt(committed, geometry, frame)
      expect(effective.left).toBeCloseTo(committed.left, 6)
      expect(effective.top).toBeCloseTo(committed.top, 6)
      expect(effective.width).toBeCloseTo(committed.width, 6)
      expect(effective.height).toBeCloseTo(committed.height, 6)
      expect(effective.borderTopLeftRadius).toBeCloseTo(committed.borderTopLeftRadius, 6)
    }
  })

  test('adopts the settled resting base on the UI thread at the landing frame', async () => {
    const geometry = mapGeometry(makeMutable(0))
    const progress = makeMutable(0)
    const expandedBar = restingGlassAt(false)
    const collapsed = restingGlassAt(true)
    await renderLayer(geometry, expandedBar, progress)

    const reaction = reactions.at(-1)
    if (!reaction) throw new Error('base layout reaction was not registered')
    const drive = () => reaction.react(reaction.prepare())

    // Mid-morph: the base stays the committed start pose (no flip mid-flight).
    geometry.barProgress.value = 0.5
    drive()
    const mid = glassLayoutAt(expandedBar, geometry, 0.5)
    expect(mid.effective.left).toBeCloseTo(expandedBar.left, 6)
    assertRect(glassRectAt(expandedBar, geometry, 0.5), contentRectAt(0.5))

    // Landing frame: the live rect is the resting pose — the base adopts it and
    // the transform returns to identity in the same UI pass.
    geometry.barProgress.value = 1
    drive()
    const landed = glassLayoutAt(collapsed, geometry, 1)
    expect(landed.effective.left).toBeCloseTo(collapsed.left, 6)
    expect(landed.effective.width).toBeCloseTo(collapsed.width, 6)
    expect(landed.effective.borderTopLeftRadius).toBeCloseTo(collapsed.borderTopLeftRadius, 6)
    assertRect(glassRectAt(collapsed, geometry, 1), contentRectAt(1))
  })
})

describe('<BlurGlassLayer> tab-bar-tap expand driver parity', () => {
  beforeEach(() => {
    worklets.length = 0
    oneLineBarMorphDriver.reset()
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const renderDriver = async () => {
    const ctx = createCtx()
    await act(async () => {
      setBarCollapsed(ctx, true)
    })
    const geometry = mapGeometry(oneLineBarMorphDriver.progress)
    const committed = restingGlassAt(true)

    const Harness = () => {
      useAtomMorphDriver(oneLineBarMorphDriver)

      return null
    }

    await renderWithProviders(
      <>
        <Harness />
        <ExpandFlightProvider value={geometry}>
          <BlurGlassLayer
            isLight
            blurOpacityStyle={{}}
            progress={makeMutable(0)}
            restingGlassStyle={committed}
            tabBarHeight={TAB_BAR_HEIGHT}
            styles={createStyles(LightTheme)}
          />
        </ExpandFlightProvider>
      </>,
      { ctx },
    )

    return { committed, ctx, geometry }
  }

  test('tapping the collapsed tab bar expands glass and content as one body per frame', async () => {
    const { committed, ctx, geometry } = await renderDriver()
    const drift: Array<{ content: Rect; glass: Rect }> = []

    // The active collapsed tab circle press runs `setBarCollapsed(ctx, false)`.
    await act(async () => {
      setBarCollapsed(ctx, false)
    })
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    drift.push({
      content: contentRectAt(oneLineBarMorphDriver.progress.value),
      glass: glassRectAt(committed, geometry, oneLineBarMorphDriver.progress.value),
    })
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    drift.push({
      content: contentRectAt(oneLineBarMorphDriver.progress.value),
      glass: glassRectAt(committed, geometry, oneLineBarMorphDriver.progress.value),
    })

    for (const { content, glass } of drift) assertRect(glass, content)
  })

  test('scroll collapse and tab-bar expand read the same driver value', async () => {
    const { committed, ctx, geometry } = await renderDriver()

    // Tab-bar expand: the collapsed active circle press runs `setBarCollapsed(false)`.
    await act(async () => {
      setBarCollapsed(ctx, false)
    })
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    const expandMid = oneLineBarMorphDriver.progress.value
    // Land the expand so the scroll collapse starts from the expanded rest.
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    expect(oneLineBarMorphDriver.progress.value).toBe(0)

    // Scroll collapse: `useBarCollapseOnScroll` flips the same atom.
    await act(async () => {
      setBarCollapsed(ctx, true)
    })
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    const collapseMid = oneLineBarMorphDriver.progress.value

    expect(expandMid).toBeCloseTo(0.5, 6)
    expect(collapseMid).toBeCloseTo(0.5, 6)
    // Both triggers drive the same driver value, so the same mid-flight glass
    // pose equals the content pose on both directions.
    assertRect(glassRectAt(committed, geometry, collapseMid), contentRectAt(collapseMid))
    assertRect(glassRectAt(committed, geometry, expandMid), contentRectAt(expandMid))
  })
})
