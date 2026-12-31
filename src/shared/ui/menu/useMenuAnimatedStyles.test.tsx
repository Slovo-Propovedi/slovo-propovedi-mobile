import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'

type StyleWorklet = () => {
  opacity?: number
  transform?: Array<Record<string, number>>
}

const shared = (value: number) => ({ value }) as SharedValue<number>
const worklets: StyleWorklet[] = []

const useStyles = () => {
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
      scale: shared(1),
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

    // Registration order: menu container, content layer, touch glow, backdrop dim.
    const contentWorklet = worklets[1]
    expect(contentWorklet()).toEqual({ transform: [{ translateY: 0 }] })

    drag.contentY.value = 24
    expect(contentWorklet()).toEqual({ transform: [{ translateY: 24 }] })
  })

  test('drives the touch glow opacity and centres it on the touched point', async () => {
    const { result } = await renderHook(useStyles)
    const { drag, glowAnimatedStyle } = result.current

    expect(glowAnimatedStyle).toBeDefined()

    const glowWorklet = worklets[2]
    expect(glowWorklet()).toMatchObject({ opacity: 0 })

    drag.glowOpacity.value = 1
    drag.glowX.value = 200
    drag.glowY.value = 100

    expect(glowWorklet()).toEqual({
      opacity: 1,
      transform: [{ translateX: 140 }, { translateY: 40 }],
    })
  })
})
