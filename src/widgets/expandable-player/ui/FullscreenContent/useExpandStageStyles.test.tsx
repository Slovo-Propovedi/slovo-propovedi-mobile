import { act, render, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { ExpandStagingContext } from './expandStagingContext'
import {
  useExpandSecondaryStyle,
  useExpandStagingValue,
  useExpandTransportStyle,
} from './useExpandStageStyles'

interface CapturedStyle {
  opacity?: number
  transform?: Array<Record<string, number>>
}

type StyleWorklet = () => CapturedStyle

const worklets: Array<StyleWorklet> = []

const Probe = () => {
  const transportStyle = useExpandTransportStyle()
  const secondaryStyle = useExpandSecondaryStyle()

  return (
    <>
      <Animated.View style={transportStyle} />
      <Animated.View style={secondaryStyle} />
    </>
  )
}

const progressRef: { current: null | SharedValue<number> } = { current: null }

const readProgress = (): null | SharedValue<number> => progressRef.current

const renderStaged = async (initialProgress: number, reducedMotion = false) => {
  worklets.length = 0
  progressRef.current = null

  const Harness = ({ onReady }: { onReady: (progress: SharedValue<number>) => void }) => {
    const progress = useSharedValue(initialProgress)
    onReady(progress)

    return (
      <ExpandStagingContext.Provider value={{ isSettled: false, progress, reducedMotion }}>
        <Probe />
      </ExpandStagingContext.Provider>
    )
  }

  await render(
    <Harness
      onReady={progress => {
        progressRef.current = progress
      }}
    />,
  )

  const progress = readProgress()
  if (!progress) throw new Error('progress was not exposed')

  return progress
}

describe('useExpandStagingValue', () => {
  test('carries progress, settle flag and reduced motion to the staged styles', async () => {
    const progress = { value: 0 } as unknown as SharedValue<number>
    const { result } = await renderHook(() => useExpandStagingValue(progress, false))

    expect(result.current).toEqual({ isSettled: false, progress, reducedMotion: false })
  })
})

describe('expand stage styles', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('mounts the controls with staged opacity 0 before their window and 1 after', async () => {
    const progress = await renderStaged(0.8)

    // Mount order: transport, secondary — the secondary controls are still
    // fully hidden at 0.8.
    expect(worklets).toHaveLength(2)
    expect(worklets[1]()).toEqual({ opacity: 0 })

    await act(async () => {
      progress.value = 1
    })

    expect(worklets[1]()).toEqual({ opacity: 1 })
  })

  test('drives the transport pose from the same expand progress', async () => {
    const progress = await renderStaged(0.5)
    const transportPose = worklets[0]()

    expect(transportPose.opacity).toBe(0)
    expect(transportPose.transform?.[0].translateY).toBe(28)
    expect(transportPose.transform?.[1].scale).toBe(0.7)

    await act(async () => {
      progress.value = 0.7
    })

    const lateTransport = worklets[0]()

    expect(lateTransport.opacity).toBeCloseTo(4 / 7, 10)
    expect(lateTransport.transform?.[0].translateY).toBeCloseTo(12, 10)
    expect(lateTransport.transform?.[1].scale).toBeCloseTo(0.8714285714285714, 10)
  })

  test('holds the rest poses when the staging scope is absent', async () => {
    worklets.length = 0
    await renderHook(() => {
      useExpandTransportStyle()
      useExpandSecondaryStyle()
    })

    expect({ secondary: worklets[1](), transport: worklets[0]() }).toEqual({
      secondary: { opacity: 0 },
      transport: { opacity: 0, transform: [{ translateY: 28 }, { scale: 0.7 }] },
    })
  })

  test('renders reduced motion at the final pose immediately', async () => {
    await renderStaged(0, true)

    expect(worklets[0]()).toEqual({
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
    })
    expect(worklets[1]()).toEqual({ opacity: 1 })
  })
})
