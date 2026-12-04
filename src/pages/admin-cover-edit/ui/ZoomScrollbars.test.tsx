import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { ZoomScrollbars } from './ZoomScrollbars'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: (index?: number) => Record<string, unknown>
    pans: () => Record<string, unknown>[]
    reset: () => void
  }
}

const VERTICAL = 0
const HORIZONTAL = 1
const SLOP_ALONG_BAR = 16
const ISLAND_RECT = { height: 56, left: 224, top: 16, width: 160 }
const ZOOM_ISLAND_RECT = { height: 56, left: 120, top: 328, width: 160 }
const CONTENT = { height: 300, width: 300 }
const VIEWPORT = { height: 400, width: 400 }

const renderBars = async (zoomScale = 2) => {
  const panX = makeMutable(0)
  const panY = makeMutable(0)
  const zoom = makeMutable(zoomScale)

  await renderWithProviders(
    <ZoomScrollbars
      panX={panX}
      panY={panY}
      zoom={zoom}
      zoomScale={zoomScale}
      islandRect={ISLAND_RECT}
      contentWidth={CONTENT.width}
      contentHeight={CONTENT.height}
      viewportWidth={VIEWPORT.width}
      viewportHeight={VIEWPORT.height}
      zoomIslandRect={ZOOM_ISLAND_RECT}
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

    // 2× of the 200 pt content spans 400 pt; 15 pt of thumb travel is ~38 pt of pan.
    expect(panY.value).toBeCloseTo(-38.14, 1)
    expect(panY.value).toBeGreaterThanOrEqual(-200)
  })

  test('drags the horizontal thumb and clamps at the edge', async () => {
    const { panX } = await renderBars()

    await drag(HORIZONTAL, { translationX: 90 })

    expect(panX.value).toBe(-100)
  })

  test('omits an axis with nothing to scroll', async () => {
    await renderBars(1)

    expect(__gestureMock.pans()).toHaveLength(0)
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
