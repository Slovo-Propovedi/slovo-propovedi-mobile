import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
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

const useStyles = (scaleValue = 1, opts?: { menuHeight?: number; startScale?: number }) => {
  const drag = {
    contentY: shared(0),
    dragStart: shared(0),
    dragY: shared(0),
    glowOpacity: shared(0),
    glowX: shared(0),
    glowY: shared(0),
    jellyRadius: shared(22),
    jellyScaleX: shared(1),
    jellyScaleY: shared(1),
  }

  return {
    drag,
    ...useMenuAnimatedStyles({
      dimOpacity: shared(0),
      drag,
      menuHeight: opts?.menuHeight ?? 200,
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

  test('drives the touch glow opacity and centres it on the touched point', async () => {
    const { result } = await renderHook(useStyles)
    const { drag, glowAnimatedStyle } = result.current

    expect(glowAnimatedStyle).toBeDefined()

    const glowWorklet = worklets[3]
    expect(glowWorklet()).toMatchObject({ opacity: 0 })

    drag.glowOpacity.value = 1
    drag.glowX.value = 200
    drag.glowY.value = 100

    expect(glowWorklet()).toEqual({
      opacity: 1,
      transform: [{ translateX: 140 }, { translateY: 40 }],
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
    expect(radius.borderTopLeftRadius).toBe(22)
    expect(radius.borderTopRightRadius).toBe(22)
    expect(radius.borderBottomRightRadius).toBe(22)
    expect(radius.borderBottomLeftRadius).toBe(22)
    expect(style.transform).toEqual([
      { translateX: 0 },
      { translateY: 0 },
      { scale: 1 },
      { scaleX: 1 },
      { scaleY: 1 },
    ])
  })

  test('starts as a circle (button state) at entrance start', async () => {
    // scale == startScale => s=1, circle radius = menuHeight/2 (capped at 60)
    await renderHook(() => useStyles(0.2, { menuHeight: 200, startScale: 0.2 }))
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

  test('applies gooey alternating corner bulge mid-entrance', async () => {
    // scale 0.84, startScale 0.2 => s=0.2
    await renderHook(() => useStyles(0.84, { menuHeight: 200, startScale: 0.2 }))
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()
    const s = (1 - 0.84) / (1 - 0.2)
    const wobble = Math.sin(s * Math.PI * 2)
    const circle = 60
    const base = 22 + (circle - 22) * s
    const bulge = Math.sin(s * Math.PI) * s

    expect(radius.borderTopLeftRadius).toBeCloseTo(base + 20 * bulge)
    expect(radius.borderTopRightRadius).toBeCloseTo(base + 6 * bulge)
    expect(radius.borderBottomRightRadius).toBeCloseTo(base + 20 * bulge)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(base + 6 * bulge)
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
