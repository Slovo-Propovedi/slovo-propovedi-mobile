import { act, render, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import {
  MINI_CONTENT_SIDE_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from '../ExpandablePlayer/miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from '../ExpandablePlayer/miniWideStyles'
import { ExpandStagingContext } from './expandStagingContext'
import {
  useExpandSecondaryStyle,
  useExpandStagingValue,
  useExpandTitleStyle,
  useExpandTransportStyle,
} from './useExpandStageStyles'

let mockWindowHeight = 800
let mockWindowWidth = 400
let mockIsWideLayout = false

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
  useIsWideLayout: () => mockIsWideLayout,
}))

interface CapturedStyle {
  opacity?: number
  transform?: Array<Record<string, number>>
}

type StyleWorklet = () => CapturedStyle

const worklets: Array<StyleWorklet> = []

const Probe = () => {
  const titleStyle = useExpandTitleStyle()
  const transportStyle = useExpandTransportStyle()
  const secondaryStyle = useExpandSecondaryStyle()

  return (
    <>
      <Animated.View style={titleStyle} />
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
      <ExpandStagingContext.Provider
        value={{
          artworkStart: { scale: 0.2, translateX: -100, translateY: -200 },
          isSettled: false,
          progress,
          reducedMotion,
        }}
      >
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
  beforeEach(() => {
    mockWindowHeight = 800
    mockWindowWidth = 400
    mockIsWideLayout = false
  })

  test('derives the artwork start pose from the mini artwork slot to the cover slot', async () => {
    const progress = { value: 0 } as unknown as SharedValue<number>
    const { result } = await renderHook(() => useExpandStagingValue(progress, false))

    expect(result.current.artworkStart.scale).toBeCloseTo(36 / 248, 5)
    expect(result.current.artworkStart.translateX).toBe(-166)
    expect(result.current.artworkStart.translateY).toBe(-233)
    expect(result.current.isSettled).toBe(false)
  })

  test('derives the wide artwork start pose from the wide pill layout constants', async () => {
    mockIsWideLayout = true
    const progress = { value: 0 } as unknown as SharedValue<number>
    const { result } = await renderHook(() => useExpandStagingValue(progress, false))

    const expectedCenterX =
      MINI_CONTENT_SIDE_INSET +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRANSPORT_WIDTH +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRACK_INFO_INSET +
      MINI_WIDE_ARTWORK_SIZE / 2

    expect(expectedCenterX).toBe(284)
    expect(result.current.artworkStart.scale).toBeCloseTo(MINI_WIDE_ARTWORK_SIZE / 248, 5)
    expect(result.current.artworkStart.translateX).toBe(expectedCenterX - mockWindowWidth / 2)
    expect(result.current.artworkStart.translateY).toBe(-225)
    expect(result.current.isSettled).toBe(false)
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

    // Mount order: title, transport, secondary — the lead stages are already
    // in place at 0.8, while the secondary controls are still fully hidden.
    expect(worklets).toHaveLength(3)
    expect(worklets[2]()).toEqual({ opacity: 0 })

    await act(async () => {
      progress.value = 1
    })

    expect(worklets[2]()).toEqual({ opacity: 1 })
  })

  test('drives the title and transport poses from the same expand progress', async () => {
    const progress = await renderStaged(0.5)
    const titlePose = worklets[0]()
    const transportPose = worklets[1]()

    expect(titlePose.opacity).toBeCloseTo(0.5, 10)
    expect(titlePose.transform?.[0].translateY).toBeCloseTo(10, 10)
    expect(titlePose.transform?.[1].scale).toBeCloseTo(0.925, 10)
    expect(transportPose.opacity).toBe(0)
    expect(transportPose.transform?.[0].translateY).toBe(28)
    expect(transportPose.transform?.[1].scale).toBe(0.7)

    await act(async () => {
      progress.value = 0.7
    })

    const lateTransport = worklets[1]()

    expect(lateTransport.opacity).toBeCloseTo(4 / 7, 10)
    expect(lateTransport.transform?.[0].translateY).toBeCloseTo(12, 10)
    expect(lateTransport.transform?.[1].scale).toBeCloseTo(0.8714285714285714, 10)
  })

  test('renders reduced motion at the final pose immediately', async () => {
    await renderStaged(0, true)

    expect(worklets[0]()).toEqual({
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
    })
    expect(worklets[1]()).toEqual({
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }],
    })
    expect(worklets[2]()).toEqual({ opacity: 1 })
  })
})
