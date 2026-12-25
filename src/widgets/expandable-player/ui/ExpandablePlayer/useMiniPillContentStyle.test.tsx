import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { useMiniPillContentStyle } from './useMiniPillContentStyle'

type StyleWorklet = () => { opacity: number }

const worklets: StyleWorklet[] = []
const progressRef: { current: null | SharedValue<number> } = { current: null }
const readProgress = (): null | SharedValue<number> => progressRef.current

const renderStyle = async (initialProgress: number) => {
  worklets.length = 0
  progressRef.current = null

  await renderHook(() => {
    const progress = useSharedValue(initialProgress)
    progressRef.current = progress

    return useMiniPillContentStyle(progress)
  })

  const progress = readProgress()
  const worklet = worklets.at(-1)
  if (!progress || !worklet) throw new Error('pill content style was not exposed')

  return { progress, worklet }
}

describe('useMiniPillContentStyle', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('fades the pill content out smoothly over the early expand window', async () => {
    const { progress, worklet } = await renderStyle(0)

    expect(worklet().opacity).toBe(1)
    progress.value = 0.075
    expect(worklet().opacity).toBeCloseTo(0.5, 10)
    progress.value = 0.15
    expect(worklet().opacity).toBe(0)
    progress.value = 0.6
    expect(worklet().opacity).toBe(0)
  })

  test('keeps the first drag frame visible instead of vanishing', async () => {
    const { progress, worklet } = await renderStyle(0)

    progress.value = 0.02
    expect(worklet().opacity).toBeGreaterThan(0.8)
  })

  test('reverses smoothly on collapse', async () => {
    const { progress, worklet } = await renderStyle(0.5)

    expect(worklet().opacity).toBe(0)
    progress.value = 0.075
    expect(worklet().opacity).toBeCloseTo(0.5, 10)
    progress.value = 0
    expect(worklet().opacity).toBe(1)
  })
})
