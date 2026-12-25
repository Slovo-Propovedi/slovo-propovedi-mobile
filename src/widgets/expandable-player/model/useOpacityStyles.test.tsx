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

describe('useOpacityStyles — sheet visibility', () => {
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
      // Registration order: backdrop(dim), mini, full, sheetVisibility.
      progress,
      sheetVisibility: worklets[3],
    }
  }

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
