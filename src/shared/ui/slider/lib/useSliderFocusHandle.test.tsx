import { renderHook } from '@testing-library/react-native'
import { type SliderFocusHandleRef } from './sliderFocus.types'
import { useSliderFocusHandle } from './useSliderFocusHandle'

const createGlide = () => jest.fn<boolean, [number]>(() => true)

const renderFocusHandle = async (glideToOffset = createGlide()) => {
  const focusHandleRef: SliderFocusHandleRef = { current: null }
  const { result } = await renderHook(() =>
    useSliderFocusHandle({
      columnCount: 3,
      focusHandleRef,
      glideToOffset,
      itemCount: 5,
      rows: 2,
    }),
  )

  return { focusHandleRef, getItemRef: result.current.getItemRef, glideToOffset }
}

describe('useSliderFocusHandle', () => {
  test('publishes the grid shape on the shared handle', async () => {
    const { focusHandleRef } = await renderFocusHandle()

    expect(focusHandleRef.current).toMatchObject({ columnCount: 3, itemCount: 5, rows: 2 })
  })

  test('maps a registered slide element back to its global index', async () => {
    const { focusHandleRef, getItemRef } = await renderFocusHandle()
    const node = { focus: jest.fn() }

    getItemRef(1)(node)

    expect(focusHandleRef.current?.findItemIndex(node)).toBe(1)
  })

  test('forgets an unregistered slide element', async () => {
    const { focusHandleRef, getItemRef } = await renderFocusHandle()
    const node = { focus: jest.fn() }

    getItemRef(2)(node)
    getItemRef(2)(null)

    expect(focusHandleRef.current?.findItemIndex(node)).toBeNull()
  })

  test('same index returns the same stable registration callback', async () => {
    const { getItemRef } = await renderFocusHandle()

    expect(getItemRef(0)).toBe(getItemRef(0))
  })

  test('focuses the slide element and glides to its column', async () => {
    const { focusHandleRef, getItemRef, glideToOffset } = await renderFocusHandle()
    const node = { focus: jest.fn() }
    getItemRef(3)(node)

    focusHandleRef.current?.focusItem(3)

    expect(node.focus).toHaveBeenCalledTimes(1)
    // rows = 2: global index 3 lives in column 1.
    expect(glideToOffset).toHaveBeenCalledWith(1)
  })

  test('still glides when the target column is not mounted yet', async () => {
    const { focusHandleRef, glideToOffset } = await renderFocusHandle()

    expect(() => focusHandleRef.current?.focusItem(4)).not.toThrow()
    expect(glideToOffset).toHaveBeenCalledWith(2)
  })
})
