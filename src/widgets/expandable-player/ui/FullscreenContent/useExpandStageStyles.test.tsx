import { act, render, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { ExpandStagingContext } from './expandStagingContext'
import { useExpandSecondaryStyle, useExpandStagingValue } from './useExpandStageStyles'

interface CapturedStyle {
  opacity?: number
  transform?: Array<Record<string, number>>
}

type StyleWorklet = () => CapturedStyle

const worklets: Array<StyleWorklet> = []

const Probe = () => {
  const secondaryStyle = useExpandSecondaryStyle()

  return <Animated.View style={secondaryStyle} />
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

  test('mounts the secondary controls with staged opacity 0 before their window and 1 after', async () => {
    const progress = await renderStaged(0.8)

    expect(worklets).toHaveLength(1)
    expect(worklets[0]()).toEqual({ opacity: 0 })

    await act(async () => {
      progress.value = 1
    })

    expect(worklets[0]()).toEqual({ opacity: 1 })
  })

  test('holds the rest pose when the staging scope is absent', async () => {
    worklets.length = 0
    await renderHook(() => useExpandSecondaryStyle())

    expect(worklets[0]()).toEqual({ opacity: 0 })
  })

  test('renders reduced motion at the final pose immediately', async () => {
    await renderStaged(0, true)

    expect(worklets[0]()).toEqual({ opacity: 1 })
  })
})
