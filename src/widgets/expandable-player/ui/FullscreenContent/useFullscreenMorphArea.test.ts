import { act, renderHook } from '@testing-library/react-native'
import { type RefObject } from 'react'
import { type LayoutChangeEvent } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import { BOTTOM_CONTROLS_CONTENT_HEIGHT } from './useFullscreenCollapseStyles'
import { useFullscreenMorphArea } from './useFullscreenMorphArea'

let mockFontScale = 1
let mockWindowHeight = 800
let mockWindowWidth = 400

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: mockFontScale, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
}))

const TRACK_INFO_LINES_HEIGHT = FONT_SIZES.xxl * 1.2 * 2
const PROGRESS_TIME_TEXT_HEIGHT = FONT_SIZES.sm * 1.2
const BOTTOM_PADDING = 20

// Real fullscreen middle area: the text rows grow with the OS font scale while
// the gaps and controls stay fixed (matching the rendered Text rows).
const settledLayoutHeight = (fontScale: number) =>
  mockWindowHeight -
  BOTTOM_CONTROLS_CONTENT_HEIGHT -
  TRACK_INFO_LINES_HEIGHT * (fontScale - 1) -
  (INDENTS.low + PROGRESS_TIME_TEXT_HEIGHT * fontScale) -
  BOTTOM_PADDING

const layoutEvent = (height: number, width: number) =>
  ({ nativeEvent: { layout: { height, width, x: 0, y: 0 } } }) as LayoutChangeEvent

const renderMorphArea = async () => {
  const isSettledLayoutRef: RefObject<boolean> = { current: false }
  const onSettledLayout = jest.fn()

  const result = await renderHook(() => useFullscreenMorphArea(isSettledLayoutRef, onSettledLayout))

  return { ...result, isSettledLayoutRef, onSettledLayout }
}

describe('useFullscreenMorphArea', () => {
  beforeEach(() => {
    mockFontScale = 1
    mockWindowHeight = 800
    mockWindowWidth = 400
  })

  test('accepts a settled layout: replaces the seed, flips the flag, invokes measurement', async () => {
    const { isSettledLayoutRef, onSettledLayout, result } = await renderMorphArea()
    const settledHeight = settledLayoutHeight(1)

    await act(async () => {
      result.current.handleLayout(layoutEvent(settledHeight, 390))
    })

    expect(result.current.area).toEqual({ height: settledHeight, width: 390 })
    expect(isSettledLayoutRef.current).toBe(true)
    expect(onSettledLayout).toHaveBeenCalledTimes(1)
  })

  test('accepts a font-scaled settled layout instead of stranding the seed', async () => {
    mockFontScale = 1.3
    const { isSettledLayoutRef, onSettledLayout, result } = await renderMorphArea()
    const settledHeight = settledLayoutHeight(1.3)

    await act(async () => {
      result.current.handleLayout(layoutEvent(settledHeight, 400))
    })

    expect(result.current.area).toEqual({ height: settledHeight, width: 400 })
    expect(isSettledLayoutRef.current).toBe(true)
    expect(onSettledLayout).toHaveBeenCalledTimes(1)
  })

  test('ignores transient non-positive and mini-pill layouts', async () => {
    const { isSettledLayoutRef, onSettledLayout, result } = await renderMorphArea()
    const seededArea = result.current.area

    await act(async () => {
      result.current.handleLayout(layoutEvent(0, 400))
      result.current.handleLayout(layoutEvent(-10, 400))
      result.current.handleLayout(layoutEvent(seededArea.height * 0.5, 400))
    })

    expect(result.current.area).toEqual(seededArea)
    expect(isSettledLayoutRef.current).toBe(false)
    expect(onSettledLayout).not.toHaveBeenCalled()
  })
})
