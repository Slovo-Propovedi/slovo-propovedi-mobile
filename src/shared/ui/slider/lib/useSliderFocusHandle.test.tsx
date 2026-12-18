import { act, renderHook } from '@testing-library/react-native'
import { Platform } from 'react-native'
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

  return {
    focusHandleRef,
    getItemRef: result.current.getItemRef,
    getItemTabIndex: (index: number) => result.current.getItemTabIndex(index),
    glideToOffset,
    rememberItemFocus: result.current.rememberItemFocus,
  }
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

describe('useSliderFocusHandle web roving tab stop', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('leaves the native tab semantics untouched off web', async () => {
    restorePlatform.restore()
    const { getItemTabIndex } = await renderFocusHandle()

    expect(getItemTabIndex(0)).toBeUndefined()
  })

  test('keeps exactly one roving tab stop: the first card until memory moves it', async () => {
    const { getItemRef, getItemTabIndex, rememberItemFocus } = await renderFocusHandle()
    getItemRef(0)({ focus: jest.fn() })
    getItemRef(2)({ focus: jest.fn() })

    expect(getItemTabIndex(0)).toBe(0)
    expect(getItemTabIndex(2)).toBe(-1)

    await act(async () => {
      rememberItemFocus(2)
    })

    expect(getItemTabIndex(2)).toBe(0)
    expect(getItemTabIndex(0)).toBe(-1)
  })

  test('focusItem updates the remembered card', async () => {
    const { focusHandleRef, getItemRef, getItemTabIndex } = await renderFocusHandle()
    const node = { focus: jest.fn() }
    getItemRef(3)(node)

    await act(async () => {
      focusHandleRef.current?.focusItem(3)
    })

    expect(node.focus).toHaveBeenCalledTimes(1)
    expect(getItemTabIndex(3)).toBe(0)
  })

  test('focusEntry lands the remembered card (Tab-away then Tab-back keeps the ordinal)', async () => {
    const { focusHandleRef, getItemRef, glideToOffset, rememberItemFocus } =
      await renderFocusHandle()
    const first = { focus: jest.fn() }
    const third = { focus: jest.fn() }
    getItemRef(0)(first)
    getItemRef(3)(third)
    await act(async () => {
      rememberItemFocus(3)
    })

    let focused = false
    await act(async () => {
      focused = focusHandleRef.current?.focusEntry?.() ?? false
    })

    expect(focused).toBe(true)
    expect(third.focus).toHaveBeenCalledTimes(1)
    expect(first.focus).not.toHaveBeenCalled()
    // rows = 2: global index 3 lives in column 1.
    expect(glideToOffset).toHaveBeenLastCalledWith(1)
  })

  test('focusEntry falls back to the first card when the remembered one is virtualized out', async () => {
    const { focusHandleRef, getItemRef, rememberItemFocus } = await renderFocusHandle()
    const first = { focus: jest.fn() }
    getItemRef(0)(first)
    await act(async () => {
      rememberItemFocus(4)
    })

    await act(async () => {
      focusHandleRef.current?.focusEntry?.()
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
  })
})
