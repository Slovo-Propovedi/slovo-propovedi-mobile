import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { getWidePlayerComposition, getWideQueuePanelWidth } from '../lib/wideFullscreenPlayerLayout'
import { useWideQueueSlideStyles } from './useWideQueueSlideStyles'

let mockWindowWidth = 1024

jest.mock('./usePlayerWindowSize', () => ({
  usePlayerWindowSize: () => ({ fontScale: 1, height: 800, width: mockWindowWidth }),
}))

type StyleWorklet = () => { opacity?: number; transform?: Array<{ translateX: number }> }

const worklets: StyleWorklet[] = []

interface HarnessState {
  morphProgress: SharedValue<number>
  result: SlideStylesResult
}

interface SlideStylesResult {
  composition: { offsetX: number; width: number }
  contentShiftStyle: unknown
  panelLeft: number
  panelWidth: number
  queuePanelStyle: unknown
}

const resultRef: { current: null | SlideStylesResult } = { current: null }
const progressRef: { current: null | SharedValue<number> } = { current: null }

const Harness = ({
  isWide,
  onReady,
}: {
  isWide: boolean
  onReady: (state: HarnessState) => void
}) => {
  const morphProgress = useSharedValue(0)
  const result = useWideQueueSlideStyles({ isWide, morphProgress })

  onReady({ morphProgress, result })

  return <Text>harness</Text>
}

const exposeState = (state: HarnessState) => {
  resultRef.current = state.result
  progressRef.current = state.morphProgress
}

const requireResult = (): SlideStylesResult => {
  const result = resultRef.current
  if (!result) throw new Error('slide styles were not exposed')

  return result
}

const requireProgress = (): SharedValue<number> => {
  const progress = progressRef.current
  if (!progress) throw new Error('progress was not exposed')

  return progress
}

const renderHarness = async (isWide: boolean) => {
  worklets.length = 0
  resultRef.current = null
  progressRef.current = null

  await render(<Harness isWide={isWide} onReady={exposeState} />)

  return requireResult()
}

const translateX = (worklet: StyleWorklet | undefined): number => {
  if (!worklet) throw new Error('worklet was not registered')
  const transform = worklet().transform
  if (!transform) throw new Error('worklet transform was not registered')

  return transform[0].translateX
}

describe('useWideQueueSlideStyles', () => {
  beforeEach(() => {
    mockWindowWidth = 1024
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: StyleWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('derives the panel width from the window', async () => {
    const result = await renderHarness(true)

    expect(result.panelWidth).toBe(getWideQueuePanelWidth(1024))
  })

  test('reports the centered composition and the panel resting left edge', async () => {
    mockWindowWidth = 1440
    const result = await renderHarness(true)
    const composition = getWidePlayerComposition(1440)

    expect(result.composition).toEqual(composition)
    expect(result.panelLeft).toBe(
      composition.offsetX + composition.width - getWideQueuePanelWidth(1440),
    )
  })

  test('shifts the content by half the panel as the morph progresses', async () => {
    const result = await renderHarness(true)
    const progress = requireProgress()
    const shift = worklets[0]

    expect(result.contentShiftStyle).toBeDefined()
    expect(translateX(shift)).toBeCloseTo(0, 10)

    progress.value = 0.5
    expect(translateX(shift)).toBe(-result.panelWidth / 4)

    progress.value = 1
    expect(translateX(shift)).toBe(-result.panelWidth / 2)
  })

  test('reveals the panel only after the content shift reaches 75%', async () => {
    const result = await renderHarness(true)
    const progress = requireProgress()
    const panel = worklets[1]

    expect(result.queuePanelStyle).toBeDefined()
    expect(panel().opacity).toBe(0)
    expect(panel().transform).toBeUndefined()

    progress.value = 0.5
    expect(panel().opacity).toBe(0)

    progress.value = 0.74
    expect(panel().opacity).toBe(0)

    progress.value = 0.83
    expect(panel().opacity).toBeCloseTo(0.32, 10)

    progress.value = 1
    expect(panel().opacity).toBe(1)
  })

  test('returns no slide styles on the narrow layout', async () => {
    const result = await renderHarness(false)

    expect(result.contentShiftStyle).toBeUndefined()
    expect(result.queuePanelStyle).toBeUndefined()
  })
})
