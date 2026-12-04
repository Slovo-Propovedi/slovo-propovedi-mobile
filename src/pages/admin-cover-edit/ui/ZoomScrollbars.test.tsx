import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { ZoomScrollbars } from './ZoomScrollbars'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: (index?: number) => Record<string, unknown>
    reset: () => void
  }
}

const VERTICAL = 0
const HORIZONTAL = 1
const SLOP_ALONG_BAR = 16

const renderBars = async () => {
  const panX = makeMutable(0)
  const panY = makeMutable(0)
  const zoom = makeMutable(2)

  await renderWithProviders(
    <ZoomScrollbars
      panX={panX}
      panY={panY}
      zoom={zoom}
      containerWidth={200}
      containerHeight={100}
    />,
  )

  return { panX, panY }
}

const gestureCallback = (index: number, name: string) => {
  const callback = __gestureMock.pan(index)[name]

  return typeof callback === 'function' ? (callback as (...args: unknown[]) => unknown) : undefined
}

const drag = async (index: number, event: Record<string, number>) => {
  await act(async () => {
    gestureCallback(index, 'onStart')?.({})
    gestureCallback(index, 'onUpdate')?.(event)
  })
}

describe('<ZoomScrollbars>', () => {
  beforeEach(() => __gestureMock.reset())

  test('drags the vertical thumb into the clamped pan range', async () => {
    const { panY } = await renderBars()

    await drag(VERTICAL, { translationY: 15 })

    expect(panY.value).toBe(-37.5)
  })

  test('drags the horizontal thumb and clamps at the edge', async () => {
    const { panX } = await renderBars()

    await drag(HORIZONTAL, { translationX: 90 })

    expect(panX.value).toBe(-100)
  })

  // RNGH's touch slop is part of translationX/Y at activation, so the thumb
  // would teleport by it; activation on touch-down keeps the drag from zero.
  // The slop must also stay off the sampling surface: RNGH records the topmost
  // detector under the touch, so a cross-axis halo would swallow sampling
  // touches next to the bar. Only the bar's own length is extended.
  test('activates on touch-down with the slop along the bar only', async () => {
    await renderBars()

    expect(__gestureMock.pan(VERTICAL).minDistance).toBe(0)
    expect(__gestureMock.pan(HORIZONTAL).minDistance).toBe(0)
    expect(__gestureMock.pan(VERTICAL).hitSlop).toEqual({
      bottom: SLOP_ALONG_BAR,
      left: 0,
      right: 0,
      top: SLOP_ALONG_BAR,
    })
    expect(__gestureMock.pan(HORIZONTAL).hitSlop).toEqual({
      bottom: 0,
      left: SLOP_ALONG_BAR,
      right: SLOP_ALONG_BAR,
      top: 0,
    })
  })
})
