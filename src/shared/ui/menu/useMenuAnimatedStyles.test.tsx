import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
import { type AnchorRect } from './anchorRect'
import {
  MENU_CONTENT_ENTER_PARALLAX,
  MENU_MAX_WIDTH,
  MENU_TOUCH_GLOW_SIZE_RATIO,
} from './menuConstants'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'

type StyleWorklet = () => {
  borderBottomLeftRadius?: number
  borderBottomRightRadius?: number
  borderRadius?: number
  borderTopLeftRadius?: number
  borderTopRightRadius?: number
  height?: number
  minWidth?: number
  opacity?: number
  transform?: Array<Record<string, number>>
  width?: number
}

const ANCHOR: AnchorRect = { height: 36, width: 44, x: 300, y: 500 }

const shared = (value: number) => ({ value }) as SharedValue<number>
const worklets: StyleWorklet[] = []

// Worklet registration order: radius, menu container, content, glow, shape.
const RADIUS_WORKLET = 0
const MENU_WORKLET = 1
const CONTENT_WORKLET = 2
const GLOW_WORKLET = 3
const SHAPE_WORKLET = 4

const useStyles = (
  progressValue = 1,
  opts?: {
    anchorRect?: AnchorRect | null
    cornerS?: number
    menuHeight?: number
    menuWidth?: number
    pin?: 'bottom' | 'top'
    pivotX?: number
    pivotY?: number
  },
) => {
  const drag = {
    contentY: shared(0),
    dragStart: shared(0),
    dragY: shared(0),
    glowOpacity: shared(0),
    glowX: shared(0),
    glowY: shared(0),
    jellyRadius: shared(28),
    jellyScaleX: shared(1),
    jellyScaleY: shared(1),
  }

  return {
    drag,
    ...useMenuAnimatedStyles({
      anchorRect: opts?.anchorRect === undefined ? ANCHOR : opts.anchorRect,
      cornerS: shared(opts?.cornerS ?? 0),
      drag,
      menuHeight: opts?.menuHeight ?? 100,
      menuWidth: opts?.menuWidth ?? 160,
      opacity: shared(1),
      pin: opts?.pin ?? 'top',
      pivotX: shared(opts?.pivotX ?? 0),
      pivotY: shared(opts?.pivotY ?? 0),
      progress: shared(progressValue),
    }),
  }
}

describe('useMenuAnimatedStyles', () => {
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

  test('slides the menu content by the over-drag content offset', async () => {
    const { result } = await renderHook(useStyles)
    const { contentAnimatedStyle, drag } = result.current

    expect(contentAnimatedStyle).toBeDefined()

    const contentWorklet = worklets[CONTENT_WORKLET]
    expect(contentWorklet()).toEqual({
      opacity: 1,
      transform: [{ translateX: 0 }, { translateY: 0 }],
    })

    drag.contentY.value = 24
    expect(contentWorklet()).toEqual({
      opacity: 1,
      transform: [{ translateX: 0 }, { translateY: 24 }],
    })
  })

  test('starts the content displaced downward for an above-menu anchor', async () => {
    // Anchor above the menu: pivot (anchor − menu centre) has a positive Y.
    await renderHook(() => useStyles(0, { pivotX: 0, pivotY: 72 }))
    const content = worklets[CONTENT_WORKLET]()

    expect(MENU_CONTENT_ENTER_PARALLAX).toBe(0.6)
    expect(content.transform).toEqual([
      { translateX: 0 },
      { translateY: 72 * MENU_CONTENT_ENTER_PARALLAX },
    ])
  })

  test('starts the content displaced upward for a below-menu anchor', async () => {
    // Header menu opening downward: the anchor sits above → negative pivot Y.
    await renderHook(() => useStyles(0, { pivotX: 0, pivotY: -72 }))
    const content = worklets[CONTENT_WORKLET]()

    expect(content.transform).toEqual([
      { translateX: 0 },
      { translateY: -72 * MENU_CONTENT_ENTER_PARALLAX },
    ])
  })

  test('drops the side offset for an above-menu whose anchor is far to the right', async () => {
    // Row trigger ⋯ at the right edge, menu above it: the horizontal pivot is
    // ignored so the content enters straight down instead of from the side.
    await renderHook(() => useStyles(0, { pivotX: 152, pivotY: 220 }))
    const content = worklets[CONTENT_WORKLET]()

    expect(content.transform).toEqual([
      { translateX: 0 },
      { translateY: 220 * MENU_CONTENT_ENTER_PARALLAX },
    ])
  })

  test('starts the content displaced horizontally for a side-opening menu', async () => {
    await renderHook(() => useStyles(0, { pivotX: 100, pivotY: -50 }))
    const content = worklets[CONTENT_WORKLET]()

    expect(content.transform).toEqual([
      { translateX: 100 * MENU_CONTENT_ENTER_PARALLAX },
      { translateY: 0 },
    ])
  })

  test('settles the content direction to zero and composes the jelly offset additively', async () => {
    const { result } = await renderHook(() => useStyles(1, { pivotX: 72, pivotY: 100 }))
    const contentWorklet = worklets[CONTENT_WORKLET]
    result.current.drag.contentY.value = 24

    expect(contentWorklet().transform).toEqual([{ translateX: 0 }, { translateY: 24 }])

    // Partial progress: the dominant offset scales by (1 − progress) × parallax.
    worklets.length = 0
    await renderHook(() => useStyles(0.5, { pivotX: 72, pivotY: 100 }))
    expect(worklets[CONTENT_WORKLET]().transform).toEqual([
      { translateX: 0 },
      { translateY: 100 * MENU_CONTENT_ENTER_PARALLAX * 0.5 },
    ])
  })

  test('drives the touch glow opacity and centres a menu-width haze on the touched point', async () => {
    const { result } = await renderHook(() => useStyles(1, { menuWidth: 200 }))
    const { drag, glowAnimatedStyle } = result.current

    expect(glowAnimatedStyle).toBeDefined()

    const glowWorklet = worklets[GLOW_WORKLET]
    expect(glowWorklet()).toMatchObject({ opacity: 0 })

    // Glow diameter is menu width × 2.2, so the touch point sits at its centre.
    expect(MENU_TOUCH_GLOW_SIZE_RATIO).toBe(2.2)
    const half = (200 * MENU_TOUCH_GLOW_SIZE_RATIO) / 2
    drag.glowOpacity.value = 1
    drag.glowX.value = 200
    drag.glowY.value = 100

    expect(glowWorklet()).toEqual({
      opacity: 1,
      transform: [{ translateX: 200 - half }, { translateY: 100 - half }],
    })
  })

  test('falls back to the max menu width for the glow before the menu is measured', async () => {
    const { result } = await renderHook(() => useStyles(1, { menuWidth: 0 }))
    const { drag } = result.current

    const glowWorklet = worklets[GLOW_WORKLET]
    const half = (MENU_MAX_WIDTH * MENU_TOUCH_GLOW_SIZE_RATIO) / 2
    drag.glowX.value = 100
    drag.glowY.value = 50

    expect(glowWorklet()).toEqual({
      opacity: 0,
      transform: [{ translateX: 100 - half }, { translateY: 50 - half }],
    })
  })

  test('keeps corners perfectly round at rest (progress 1) with no wobble', async () => {
    await renderHook(() => useStyles(1))
    const radius = worklets[RADIUS_WORKLET]()
    const style = worklets[MENU_WORKLET]()

    expect(radius.borderRadius).toBeUndefined()
    expect(radius.borderTopLeftRadius).toBe(28)
    expect(radius.borderTopRightRadius).toBe(28)
    expect(radius.borderBottomRightRadius).toBe(28)
    expect(radius.borderBottomLeftRadius).toBe(28)
    expect(style.transform).toEqual([
      { translateX: 0 },
      { translateY: 0 },
      { scale: 1 },
      { scaleX: 1 },
      { scaleY: 1 },
    ])
  })

  test('starts as a perfect circle with the button diameter (progress 0, corner start)', async () => {
    // anchor 44x36 → button diameter 36, start radius 36/2 = 18.
    await renderHook(() => useStyles(0, { cornerS: 1 }))
    const radius = worklets[RADIUS_WORKLET]()
    const shape = worklets[SHAPE_WORKLET]()
    const style = worklets[MENU_WORKLET]()

    expect(shape.width).toBe(36)
    expect(shape.height).toBe(36)
    expect(shape.minWidth).toBe(36)
    expect(radius.borderTopLeftRadius).toBeCloseTo(18)
    expect(radius.borderBottomRightRadius).toBeCloseTo(18)
    // wobble at s=1 is sin(2π)=0
    expect(style.transform?.[3]).toEqual({ scaleX: 1 })
    expect(style.transform?.[4]).toEqual({ scaleY: 1 })
  })

  test('grows the surface size per axis from the button diameter to the measured menu box', async () => {
    await renderHook(() => useStyles(0.5, { cornerS: 0 }))
    const shape = worklets[SHAPE_WORKLET]()

    expect(shape.width).toBeCloseTo(36 + (160 - 36) * 0.5)
    expect(shape.height).toBeCloseTo(36 + (100 - 36) * 0.5)
  })

  test('hands the final frame back to natural layout (no size override at rest)', async () => {
    // Last animated frame (progress just under 1) equals the measured menu size.
    await renderHook(() => useStyles(0.999999, { cornerS: 0 }))
    const lastFrame = worklets[SHAPE_WORKLET]()
    expect(lastFrame.width).toBeCloseTo(160)
    expect(lastFrame.height).toBeCloseTo(100)

    // Settled: no width/height/minWidth keys so the natural layout takes over.
    worklets.length = 0
    await renderHook(() => useStyles(1, { cornerS: 0 }))
    const rest = worklets[SHAPE_WORKLET]()
    expect(rest.width).toBeUndefined()
    expect(rest.height).toBeUndefined()
    expect(rest.minWidth).toBeUndefined()
    expect(rest.borderTopLeftRadius).toBe(28)
  })

  test('centres the button circle on the anchor (translate interpolates to the menu center)', async () => {
    await renderHook(() => useStyles(0, { cornerS: 1, pivotX: 34, pivotY: 72 }))
    const style = worklets[MENU_WORKLET]()

    expect(style.transform?.[0]).toEqual({ translateX: -28 })
    expect(style.transform?.[1]).toEqual({ translateY: 104 })
  })

  test('mirrors the vertical translate for a bottom-pinned sheet menu', async () => {
    await renderHook(() => useStyles(0, { cornerS: 1, pin: 'bottom', pivotX: 58, pivotY: 68 }))
    const style = worklets[MENU_WORKLET]()

    expect(style.transform?.[0]).toEqual({ translateX: -4 })
    expect(style.transform?.[1]).toEqual({ translateY: 36 })
  })

  test('settles the corner radius to 28 after the size has landed', async () => {
    // progress at rest (1), radius driver mid-flight (0.5): only the base morphs,
    // the gooey bulge is already gone.
    await renderHook(() => useStyles(1, { cornerS: 0.5 }))
    const radius = worklets[RADIUS_WORKLET]()
    const base = 28 + (18 - 28) * 0.5

    expect(radius.borderTopLeftRadius).toBeCloseTo(base)
    expect(radius.borderBottomRightRadius).toBeCloseTo(base)
    expect(radius.borderTopRightRadius).toBeCloseTo(base)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(base)
  })

  test('holds the corner radius at the button circle through the whole size morph', async () => {
    // Size mid-flight (progress 0.5) with the radius driver still at circle.
    await renderHook(() => useStyles(0.5, { cornerS: 1 }))
    const radius = worklets[RADIUS_WORKLET]()
    const bulge = Math.sin(0.5 * Math.PI)

    expect(radius.borderTopLeftRadius).toBeCloseTo(18 + 26 * bulge)
    expect(radius.borderBottomRightRadius).toBeCloseTo(18 + 26 * bulge)
    expect(radius.borderTopRightRadius).toBeCloseTo(18 + 10 * bulge)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(18 + 10 * bulge)
  })

  test('keeps corners at rest despite the size still being at the button start', async () => {
    await renderHook(() => useStyles(0, { cornerS: 0 }))
    const radius = worklets[RADIUS_WORKLET]()

    expect(radius.borderTopLeftRadius).toBeCloseTo(28)
    expect(radius.borderTopRightRadius).toBeCloseTo(28)
    expect(radius.borderBottomRightRadius).toBeCloseTo(28)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(28)
  })

  test('applies gooey alternating corner bulge and wobble mid-morph', async () => {
    await renderHook(() => useStyles(0.25, { cornerS: 1 }))
    const radius = worklets[RADIUS_WORKLET]()
    const style = worklets[MENU_WORKLET]()
    const p = 0.25
    const wobble = Math.sin(p * Math.PI * 2)
    const bulge = Math.sin(p * Math.PI)

    expect(radius.borderTopLeftRadius).toBeCloseTo(18 + 26 * bulge)
    expect(radius.borderBottomRightRadius).toBeCloseTo(18 + 26 * bulge)
    expect(radius.borderTopRightRadius).toBeCloseTo(18 + 10 * bulge)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(18 + 10 * bulge)
    expect((style.transform?.[3] as { scaleX: number }).scaleX).toBeCloseTo(1 + 0.04 * wobble)
    expect((style.transform?.[4] as { scaleY: number }).scaleY).toBeCloseTo(1 - 0.04 * wobble)
  })

  test('falls back to the uniform scale morph when the anchor is unknown', async () => {
    await renderHook(() => useStyles(0, { anchorRect: null, cornerS: 1, menuHeight: 200 }))
    const shape = worklets[SHAPE_WORKLET]()
    const style = worklets[MENU_WORKLET]()
    const radius = worklets[RADIUS_WORKLET]()

    // No size override without a button rect; the fallback circle radius keeps the cap.
    expect(shape.width).toBeUndefined()
    expect(shape.height).toBeUndefined()
    expect(radius.borderTopLeftRadius).toBeCloseTo(60)
    expect(style.transform?.[2]).toEqual({ scale: 0.2 })
  })

  test('crossfades content in late in the unfold (one-surface morph)', async () => {
    // start (button state) -> content hidden
    await renderHook(() => useStyles(0))
    expect(worklets[CONTENT_WORKLET]().opacity).toBe(0)

    worklets.length = 0
    // settled -> content fully visible
    await renderHook(() => useStyles(1))
    expect(worklets[CONTENT_WORKLET]().opacity).toBe(1)
  })
})
