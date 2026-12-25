import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { useOpacityStyles } from './useOpacityStyles'

type StyleWorklet = () => { opacity: number }

const worklets: StyleWorklet[] = []
const progressRef: { current: null | SharedValue<number> } = { current: null }

const useCapturedOpacityStyles = (onReady: (progress: SharedValue<number>) => void) => {
  const progress = useSharedValue(0)
  onReady(progress)

  return useOpacityStyles(progress)
}

describe('useOpacityStyles — sheet backdrop crossfade', () => {
  beforeEach(() => {
    worklets.length = 0
    progressRef.current = null
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const renderStyles = async () => {
    await renderHook(() =>
      useCapturedOpacityStyles(progress => {
        progressRef.current = progress
      }),
    )
    const progress = progressRef.current
    if (!progress) throw new Error('progress was not exposed')

    return {
      // Registration order: backdropCrossfade, backdrop(dim), full, mini, sheetVisibility.
      backdropCrossfade: worklets[0],
      progress,
      sheetVisibility: worklets[4],
    }
  }

  test('crossfades the blurhash backdrop across the whole flight instead of a threshold jump', async () => {
    const { backdropCrossfade, progress } = await renderStyles()
    const opacityAt = (value: number) => {
      progress.value = value

      return backdropCrossfade().opacity
    }

    expect(opacityAt(0)).toBe(0)
    expect(opacityAt(0.01)).toBeCloseTo(0.01, 10)
    expect(opacityAt(0.3)).toBeCloseTo(0.3, 10)
    expect(opacityAt(0.6)).toBeCloseTo(0.6, 10)
    expect(opacityAt(1)).toBe(1)
  })

  test('keeps the backdrop continuous across small drag steps (no jump to full)', async () => {
    const { backdropCrossfade, progress } = await renderStyles()
    const samples = [0, 0.001, 0.01, 0.02, 0.05]
    const values = samples.map(value => {
      progress.value = value

      return backdropCrossfade().opacity
    })

    for (let index = 1; index < values.length; index += 1) {
      expect(values[index]).toBeGreaterThan(values[index - 1])
      expect(values[index] - values[index - 1]).toBeLessThan(0.05)
    }
  })

  test('keeps the sheet visibility binary: hidden at rest, visible from the first flight frame', async () => {
    const { progress, sheetVisibility } = await renderStyles()

    progress.value = 0
    expect(sheetVisibility().opacity).toBe(0)
    progress.value = 0.001
    expect(sheetVisibility().opacity).toBe(1)
    progress.value = 1
    expect(sheetVisibility().opacity).toBe(1)
  })
})
