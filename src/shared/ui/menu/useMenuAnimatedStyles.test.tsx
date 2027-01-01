import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
import { MENU_MAX_WIDTH, MENU_TOUCH_GLOW_SIZE_RATIO } from './menuConstants'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'

type StyleWorklet = () => {
  borderBottomLeftRadius?: number
  borderBottomRightRadius?: number
  borderRadius?: number
  borderTopLeftRadius?: number
  borderTopRightRadius?: number
  opacity?: number
  transform?: Array<Record<string, number>>
}

const shared = (value: number) => ({ value }) as SharedValue<number>
const worklets: StyleWorklet[] = []

const useStyles = (
  scaleValue = 1,
  opts?: { cornerS?: number; menuHeight?: number; menuWidth?: number; startScale?: number },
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
      cornerS: shared(opts?.cornerS ?? 0),
      dimOpacity: shared(0),
      drag,
      menuHeight: opts?.menuHeight ?? 200,
      menuWidth: opts?.menuWidth ?? 160,
      opacity: shared(1),
      pivotX: shared(0),
      pivotY: shared(0),
      scale: shared(scaleValue),
      startScale: shared(opts?.startScale ?? 0.2),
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

    // Registration order: radius, menu container, content layer, touch glow, backdrop dim.
    const contentWorklet = worklets[2]
    expect(contentWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })

    drag.contentY.value = 24
    expect(contentWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 24 }] })
  })

  test('drives the touch glow opacity and centres a menu-width haze on the touched point', async () => {
    const { result } = await renderHook(() => useStyles(1, { menuWidth: 200 }))
    const { drag, glowAnimatedStyle } = result.current

    expect(glowAnimatedStyle).toBeDefined()

    const glowWorklet = worklets[3]
    expect(glowWorklet()).toMatchObject({ opacity: 0 })

    // Glow diameter is menu width × 1.6, so the touch point sits at its centre.
    expect(MENU_TOUCH_GLOW_SIZE_RATIO).toBe(1.6)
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

    const glowWorklet = worklets[3]
    const half = (MENU_MAX_WIDTH * MENU_TOUCH_GLOW_SIZE_RATIO) / 2
    drag.glowX.value = 100
    drag.glowY.value = 50

    expect(glowWorklet()).toEqual({
      opacity: 0,
      transform: [{ translateX: 100 - half }, { translateY: 50 - half }],
    })
  })

  test('keeps corners perfectly round at rest (scale 1) with no wobble', async () => {
    await renderHook(() => useStyles(1))
    // Registration order: radius, menu container, content layer, touch glow, backdrop dim.
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()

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

  test('starts as a circle (button state) at the corner morph start (cornerS 1)', async () => {
    // cornerS=1 => circle radius = menuHeight/2 (capped at 60)
    await renderHook(() => useStyles(0.2, { cornerS: 1, menuHeight: 200, startScale: 0.2 }))
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()

    expect(radius.borderTopLeftRadius).toBeCloseTo(60)
    expect(radius.borderTopRightRadius).toBeCloseTo(60)
    expect(radius.borderBottomRightRadius).toBeCloseTo(60)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(60)
    // wobble at s=1 is sin(2π)=0
    expect(style.transform?.[3]).toEqual({ scaleX: 1 })
    expect(style.transform?.[4]).toEqual({ scaleY: 1 })
  })

  test('morphs corners on its own driver even after the scale has landed', async () => {
    // scale at rest (1) but corner driver mid-flight (0.5): corners still morph.
    await renderHook(() => useStyles(1, { cornerS: 0.5, menuHeight: 200, startScale: 0.2 }))
    const radiusWorklet = worklets[0]
    const radius = radiusWorklet()
    const base = 28 + (60 - 28) * 0.5
    const bulge = Math.sin(0.5 * Math.PI)

    expect(radius.borderTopLeftRadius).toBeCloseTo(base + 26 * bulge)
    expect(radius.borderBottomRightRadius).toBeCloseTo(base + 26 * bulge)
    expect(radius.borderTopRightRadius).toBeCloseTo(base + 10 * bulge)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(base + 10 * bulge)
  })

  test('keeps corners at rest despite the scale still being at the entrance start', async () => {
    await renderHook(() => useStyles(0.2, { cornerS: 0, menuHeight: 200, startScale: 0.2 }))
    const radius = worklets[0]()

    expect(radius.borderTopLeftRadius).toBeCloseTo(28)
    expect(radius.borderTopRightRadius).toBeCloseTo(28)
    expect(radius.borderBottomRightRadius).toBeCloseTo(28)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(28)
  })

  test('applies gooey alternating corner bulge and wobble mid-morph', async () => {
    await renderHook(() => useStyles(1, { cornerS: 0.25, menuHeight: 200 }))
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()
    const s = 0.25
    const wobble = Math.sin(s * Math.PI * 2)
    const base = 28 + (60 - 28) * s
    const bulge = Math.sin(s * Math.PI)

    expect(radius.borderTopLeftRadius).toBeCloseTo(base + 26 * bulge)
    expect(radius.borderBottomRightRadius).toBeCloseTo(base + 26 * bulge)
    expect(radius.borderTopRightRadius).toBeCloseTo(base + 10 * bulge)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(base + 10 * bulge)
    expect((style.transform?.[3] as { scaleX: number }).scaleX).toBeCloseTo(1 + 0.04 * wobble)
    expect((style.transform?.[4] as { scaleY: number }).scaleY).toBeCloseTo(1 - 0.04 * wobble)
  })

  test('crossfades content in late in the unfold (one-surface morph)', async () => {
    // start (s=1, button state) -> content hidden
    await renderHook(() => useStyles(0.2, { menuHeight: 200, startScale: 0.2 }))
    const contentStart = worklets[2]()
    expect(contentStart.opacity).toBe(0)

    worklets.length = 0
    // settled (s=0) -> content fully visible
    await renderHook(() => useStyles(1, { menuHeight: 200, startScale: 0.2 }))
    const contentEnd = worklets[2]()
    expect(contentEnd.opacity).toBe(1)
  })
})
