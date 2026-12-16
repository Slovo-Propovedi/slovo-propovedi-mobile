import { act, renderHook } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../../lib/tv/requestNativeFocus'
import { useSliderDpadEntryFocus } from './useSliderDpadEntryFocus'

const mockedRequestNativeFocus = jest.mocked(requestNativeFocus)

jest.mock('../../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

const createNode = () => ({ requestTVFocus: jest.fn() })

const flushBlur = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

describe('useSliderDpadEntryFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  const renderEntry = async (itemCount = 5) => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    const rendered = await renderHook(() => useSliderDpadEntryFocus(itemCount))
    const entry = rendered.result.current
    if (entry === undefined) throw new Error('entry focus was not enabled')

    const nodes = Array.from({ length: itemCount }, createNode)
    nodes.forEach((node, index) => entry.getEntryRef(index)(node as unknown as ViewInstance))

    return { ...rendered, entry, nodes }
  }

  test('is inert off D-pad platforms', async () => {
    const { result } = await renderHook(() => useSliderDpadEntryFocus(5))

    expect(result.current).toBeUndefined()
  })

  test('redirects an unscrolled entry on any card back to the first card', async () => {
    const { entry, nodes } = await renderEntry()
    const acceptWrong = jest.fn()
    const acceptFirst = jest.fn()

    await act(async () => {
      entry.handleFocus(3, acceptWrong)
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).toHaveBeenLastCalledWith(nodes[0])
    expect(acceptWrong).not.toHaveBeenCalled()

    // The first card receives the redirected native focus.
    await act(async () => {
      entry.handleFocus(0, acceptFirst)
    })

    expect(acceptFirst).toHaveBeenCalledTimes(1)
  })

  test('accepts the first card directly without redirecting', async () => {
    const { entry } = await renderEntry()
    const accept = jest.fn()

    await act(async () => {
      entry.handleFocus(0, accept)
    })

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
    expect(accept).toHaveBeenCalledTimes(1)
  })

  test('keeps in-row Left/Right moves untouched and tracks the last ordinal', async () => {
    const { entry } = await renderEntry()
    const acceptFirst = jest.fn()
    const acceptThird = jest.fn()

    await act(async () => {
      entry.handleFocus(0, acceptFirst)
    })
    await act(async () => {
      entry.handleBlur()
      entry.handleFocus(3, acceptThird)
    })

    expect(acceptThird).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })

  test('restores the stored ordinal and scrolls to it when the row was scrolled', async () => {
    const { entry, nodes } = await renderEntry()
    const acceptThird = jest.fn()
    const acceptWrong = jest.fn()
    const acceptRestored = jest.fn()

    await act(async () => {
      entry.handleFocus(0, jest.fn())
      entry.handleBlur()
      entry.handleFocus(3, acceptThird)
    })
    await act(async () => {
      entry.handleScroll({ nativeEvent: { contentOffset: { x: 320 } } })
    })
    await act(async () => {
      entry.handleBlur()
    })
    await flushBlur()

    await act(async () => {
      entry.handleFocus(1, acceptWrong)
    })

    expect(mockedRequestNativeFocus).toHaveBeenLastCalledWith(nodes[3])
    expect(acceptWrong).not.toHaveBeenCalled()

    await act(async () => {
      entry.handleFocus(3, acceptRestored)
    })

    expect(acceptRestored).toHaveBeenCalledTimes(1)
  })

  test('resets a stored ordinal when a later entry is unscrolled', async () => {
    const { entry, nodes } = await renderEntry()
    const accept = jest.fn()

    await act(async () => {
      entry.handleFocus(4, jest.fn())
      // Direct internal move: mark 4 as the stored ordinal.
      entry.handleBlur()
      entry.handleFocus(4, jest.fn())
    })
    await act(async () => {
      entry.handleBlur()
    })
    await flushBlur()

    // Unscrolled row: the next entry must go to 0, not the stored 4.
    await act(async () => {
      entry.handleFocus(2, accept)
    })

    expect(mockedRequestNativeFocus).toHaveBeenLastCalledWith(nodes[0])
    expect(accept).not.toHaveBeenCalled()

    await act(async () => {
      entry.handleFocus(0, accept)
    })
    expect(accept).toHaveBeenCalledTimes(1)
  })

  test('does not share the stored ordinal between slider rows', async () => {
    const { entry, nodes } = await renderEntry()
    const accept = jest.fn()

    await act(async () => {
      entry.handleFocus(0, jest.fn())
      entry.handleBlur()
      entry.handleFocus(4, jest.fn())
      entry.handleScroll({ nativeEvent: { contentOffset: { x: 320 } } })
      entry.handleBlur()
    })
    await flushBlur()

    const other = await renderHook(() => useSliderDpadEntryFocus(5))
    const otherEntry = other.result.current
    if (otherEntry === undefined) throw new Error('entry focus was not enabled')
    const otherNodes = Array.from({ length: 5 }, createNode)
    otherNodes.forEach((node, index) =>
      otherEntry.getEntryRef(index)(node as unknown as ViewInstance),
    )

    await act(async () => {
      otherEntry.handleFocus(3, accept)
    })

    expect(mockedRequestNativeFocus).toHaveBeenLastCalledWith(otherNodes[0])
    expect(mockedRequestNativeFocus).not.toHaveBeenCalledWith(otherNodes[4])
    expect(mockedRequestNativeFocus).not.toHaveBeenCalledWith(nodes[4])
    expect(accept).not.toHaveBeenCalled()
  })

  test('treats Up-entry with the same rule (direction-agnostic focus path)', async () => {
    const { entry, nodes } = await renderEntry()
    const accept = jest.fn()

    await act(async () => {
      entry.handleFocus(0, jest.fn())
      entry.handleBlur()
      entry.handleFocus(3, jest.fn())
    })
    await act(async () => {
      entry.handleScroll({ nativeEvent: { contentOffset: { x: 300 } } })
      entry.handleBlur()
    })
    await flushBlur()

    // Focus entering from below follows the same handleFocus path.
    await act(async () => {
      entry.handleFocus(2, accept)
    })

    expect(mockedRequestNativeFocus).toHaveBeenLastCalledWith(nodes[3])
    expect(accept).not.toHaveBeenCalled()
  })
})
