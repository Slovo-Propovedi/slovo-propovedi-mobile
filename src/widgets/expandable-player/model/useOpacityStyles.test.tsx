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

describe('useOpacityStyles', () => {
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
      // Registration order: backdrop(dim), mini shell, full, sheetVisibility.
      backdrop: worklets[0],
      miniShell: worklets[1],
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

  test('ramps the full-window dim only over the end of the flight', async () => {
    const { backdrop, progress } = await renderStyles()

    progress.value = 0
    expect(backdrop().opacity).toBe(0)
    progress.value = 0.5
    expect(backdrop().opacity).toBe(0)
    progress.value = 0.85
    expect(backdrop().opacity).toBe(0)
    progress.value = 0.925
    expect(backdrop().opacity).toBeCloseTo(0.25, 10)
    progress.value = 1
    expect(backdrop().opacity).toBeCloseTo(0.5, 10)
  })

  test('fades the pill shell over the same early window as its content', async () => {
    const { miniShell, progress } = await renderStyles()

    progress.value = 0
    expect(miniShell().opacity).toBe(1)
    progress.value = 0.075
    expect(miniShell().opacity).toBeCloseTo(0.5, 10)
    progress.value = 0.15
    expect(miniShell().opacity).toBe(0)
    progress.value = 0.4
    expect(miniShell().opacity).toBe(0)
  })
})
