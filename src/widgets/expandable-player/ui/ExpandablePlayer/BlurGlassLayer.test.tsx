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
  const { View } = jest.requireActual('react-native')

  return {
    GlassSurface: () => <View testID='blur-glass-surface' />,
    usePageBlurTarget: () => null,
  }
})

const WIDTH = 400
const HEIGHT = 800
const TAB_BAR_HEIGHT = 98
const WIDE_BOTTOM_INSET = 20

interface Rect {
  height: number
  left: number
  top: number
  width: number
}

type StyleWorklet = () => Record<string, unknown>

const worklets: StyleWorklet[] = []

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

// Effective rect of the blur glass: native animated worklets win over the committed shadow-tree style.
const glassRectAt = (
  committed: Record<string, unknown>,
  geometry: ExpandFlightGeometry,
  barProgress: number,
): Rect => {
  geometry.barProgress.value = barProgress
  const effective: Record<string, unknown> = { ...committed }
  for (const worklet of worklets) Object.assign(effective, worklet())

  return {
    height: effective.height as number,
    left: effective.left as number,
    top: effective.top as number,
    width: effective.width as number,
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
) => {
  await renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <BlurGlassLayer
        isLight
        blurOpacityStyle={{}}
        progress={makeMutable(0)}
        tabBarHeight={TAB_BAR_HEIGHT}
        styles={createStyles(LightTheme)}
        restingGlassStyle={restingGlassStyle}
      />
    </ExpandFlightProvider>,
  )
}

describe('<BlurGlassLayer> bar-morph substrate tracking', () => {
  beforeEach(() => {
    worklets.length = 0
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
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
