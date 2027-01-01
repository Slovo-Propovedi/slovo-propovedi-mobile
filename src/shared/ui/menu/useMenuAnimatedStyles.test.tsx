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

const useStyles = (scaleValue = 1) => {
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
      opacity: shared(1),
      pivotX: shared(0),
      pivotY: shared(0),
      scale: shared(scaleValue),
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

    // Registration order: menu container, radius, content layer, touch glow, backdrop dim.
    const contentWorklet = worklets[2]
    expect(contentWorklet()).toEqual({ transform: [{ translateY: 0 }] })

    drag.contentY.value = 24
    expect(contentWorklet()).toEqual({ transform: [{ translateY: 24 }] })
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

  test('applies gooey alternating corner morph at entrance start (scale 0.2)', async () => {
    await renderHook(() => useStyles(0.2))
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()

    expect(radius.borderRadius).toBeUndefined()
    expect(radius.borderTopLeftRadius).toBeCloseTo(42)
    expect(radius.borderTopRightRadius).toBeCloseTo(28)
    expect(radius.borderBottomRightRadius).toBeCloseTo(42)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(28)
    // wobble at s=1 is sin(2π)=0
    expect(style.transform?.[3]).toEqual({ scaleX: 1 })
    expect(style.transform?.[4]).toEqual({ scaleY: 1 })
  })

  test('applies cross-axis wobble mid-entrance (anti-phase, no new shared values)', async () => {
    // scale 0.84 => s=0.2, wobble=sin(0.4π)
    await renderHook(() => useStyles(0.84))
    const radiusWorklet = worklets[0]
    const menuWorklet = worklets[1]
    const style = menuWorklet()
    const radius = radiusWorklet()
    const s = (1 - 0.84) / (1 - 0.2)
    const wobble = Math.sin(s * Math.PI * 2)

    expect(radius.borderTopLeftRadius).toBeCloseTo(22 + 20 * s)
    expect(radius.borderTopRightRadius).toBeCloseTo(22 + 6 * s)
    expect(radius.borderBottomRightRadius).toBeCloseTo(22 + 20 * s)
    expect(radius.borderBottomLeftRadius).toBeCloseTo(22 + 6 * s)
    expect((style.transform?.[3] as { scaleX: number }).scaleX).toBeCloseTo(1 + 0.04 * wobble)
    expect((style.transform?.[4] as { scaleY: number }).scaleY).toBeCloseTo(1 - 0.04 * wobble)
  })
})
