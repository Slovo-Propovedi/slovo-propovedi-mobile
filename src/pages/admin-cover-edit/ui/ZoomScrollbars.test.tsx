import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { ZoomScrollbars } from './ZoomScrollbars'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: (index?: number) => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const VERTICAL = 0
const HORIZONTAL = 1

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

const drag = async (index: number, event: Record<string, number>) => {
  await act(async () => {
    __gestureMock.pan(index).onStart?.({})
    __gestureMock.pan(index).onUpdate?.(event)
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
})
