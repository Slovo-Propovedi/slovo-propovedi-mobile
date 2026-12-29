import { act, renderHook } from '@testing-library/react-native'
import { isScrollbarTintAvailable, setVerticalScrollThumbColor } from 'scrollbar-tint'
import { SCROLLBAR_THUMB_WHITE } from './scrollThumbColor'
import { useScrollThumbColor } from './useScrollThumbColor'
import { useThemedScrollThumbColor } from './useThemedScrollThumbColor'
import { useThemedScrollThumbRef } from './useThemedScrollThumbRef'

const mockIsScrollbarTintAvailable = jest.mocked(isScrollbarTintAvailable)
const mockSetVerticalScrollThumbColor = jest.mocked(setVerticalScrollThumbColor)
const mockFindNodeHandle = jest.fn()
let mockIsLight = false

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('../../ui/theme/ThemeContext/useTheme', () => ({
  useTheme: () => ({ isLight: mockIsLight }),
}))

const makeListNode = (tag: number, id?: number) => {
  const hostNode = { id, nativeTag: tag }
  const scrollViewNode = { getNativeScrollRef: jest.fn(() => hostNode) }
  const listNode = { getNativeScrollRef: jest.fn(() => scrollViewNode) }

  return { hostNode, listNode, scrollViewNode }
}

const nodeTag = (node: unknown): null | number =>
  typeof node === 'object' && node !== null && 'nativeTag' in node ? Number(node.nativeTag) : null

beforeEach(() => {
  mockIsLight = false
  mockIsScrollbarTintAvailable.mockReset().mockReturnValue(true)
  mockSetVerticalScrollThumbColor.mockReset()
  mockFindNodeHandle.mockReset().mockImplementation(nodeTag)
})

describe('useScrollThumbColor', () => {
  test('unwraps FlatList and ScrollView getNativeScrollRef to the native host view and tints it', async () => {
    const { hostNode, listNode, scrollViewNode } = makeListNode(42)

    await renderHook(() => useScrollThumbColor({ current: listNode }, SCROLLBAR_THUMB_WHITE))

    expect(listNode.getNativeScrollRef).toHaveBeenCalled()
    expect(scrollViewNode.getNativeScrollRef).toHaveBeenCalled()
    expect(mockFindNodeHandle).toHaveBeenCalledWith(hostNode)
    expect(mockSetVerticalScrollThumbColor).toHaveBeenCalledWith(42, SCROLLBAR_THUMB_WHITE)
  })

  test('handles a ScrollView ref directly and an already-native host ref', async () => {
    const scrollHost = { nativeTag: 51 }
    const scrollViewRef = { current: { getNativeScrollRef: () => scrollHost } }

    const { rerender } = await renderHook(
      ({ color, scrollRef }: { color: null | number; scrollRef: { current: unknown } | null }) =>
        useScrollThumbColor(scrollRef, color),
      { initialProps: { color: SCROLLBAR_THUMB_WHITE, scrollRef: scrollViewRef } },
    )
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(51, SCROLLBAR_THUMB_WHITE)

    const hostRef = { current: { nativeTag: 52 } }
    await rerender({ color: null, scrollRef: hostRef })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(52, null)
  })

  test('re-applies when color changes (including null restore) and when the ref target changes', async () => {
    const first = makeListNode(61)
    const second = makeListNode(62)

    const { rerender } = await renderHook(
      ({ color, scrollRef }: { color: null | number; scrollRef: { current: unknown } }) =>
        useScrollThumbColor(scrollRef, color),
      { initialProps: { color: SCROLLBAR_THUMB_WHITE, scrollRef: { current: first.listNode } } },
    )
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(61, SCROLLBAR_THUMB_WHITE)

    await rerender({ color: null, scrollRef: { current: first.listNode } })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(61, null)

    await rerender({ color: SCROLLBAR_THUMB_WHITE, scrollRef: { current: second.listNode } })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(62, SCROLLBAR_THUMB_WHITE)
  })

  test('skips node handle resolution when the native module is absent (iOS/web)', async () => {
    mockIsScrollbarTintAvailable.mockReturnValue(false)
    const { listNode } = makeListNode(71)

    await renderHook(() => useScrollThumbColor({ current: listNode }, SCROLLBAR_THUMB_WHITE))

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
    expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalled()
  })

  test('skips null refs, null inner scroll refs and unresolved node handles', async () => {
    const { rerender } = await renderHook(
      ({ scrollRef }: { scrollRef: { current: unknown } | null }) =>
        useScrollThumbColor(scrollRef, SCROLLBAR_THUMB_WHITE),
      { initialProps: { scrollRef: null } },
    )
    await rerender({ scrollRef: { current: null } })
    await rerender({ scrollRef: { current: { getNativeScrollRef: () => null } } })
    expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalled()
    expect(mockFindNodeHandle).not.toHaveBeenCalled()

    mockFindNodeHandle.mockReturnValue(null)
    await rerender({ scrollRef: { current: { nativeTag: 1 } } })
    expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalled()
  })
})

describe('useThemedScrollThumbColor', () => {
  test('passes null in the light JS theme and white in dark, following theme switches', async () => {
    const { listNode } = makeListNode(81)

    const { rerender } = await renderHook(
      ({ isLight }: { isLight: boolean }) => {
        mockIsLight = isLight
        return useThemedScrollThumbColor({ current: listNode })
      },
      { initialProps: { isLight: true } },
    )
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(81, null)

    await rerender({ isLight: false })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(81, SCROLLBAR_THUMB_WHITE)

    await rerender({ isLight: true })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(81, null)
  })
})

describe('useThemedScrollThumbRef', () => {
  test('tints the attached node with the theme color and forwards the node to outer refs', async () => {
    const outerCallback = jest.fn()
    const outerObject: { current: unknown } = { current: null }

    const { result } = await renderHook(() => {
      mockIsLight = false
      return {
        callbackRef: useThemedScrollThumbRef(outerCallback),
        objectRef: useThemedScrollThumbRef(outerObject),
      }
    })

    const hostNode = { nativeTag: 91 }
    await act(async () => {
      result.current.callbackRef(hostNode)
      result.current.objectRef(hostNode)
    })

    expect(outerCallback).toHaveBeenCalledWith(hostNode)
    expect(outerObject.current).toBe(hostNode)
    expect(mockSetVerticalScrollThumbColor).toHaveBeenCalledWith(91, SCROLLBAR_THUMB_WHITE)
  })

  test('works without an outer ref and passes null to native when switching to light', async () => {
    const { rerender, result } = await renderHook(
      ({ isLight }: { isLight: boolean }) => {
        mockIsLight = isLight
        return useThemedScrollThumbRef()
      },
      { initialProps: { isLight: false } },
    )
    const hostNode = { nativeTag: 92 }

    await act(async () => {
      result.current(hostNode)
    })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(92, SCROLLBAR_THUMB_WHITE)

    await rerender({ isLight: true })
    await act(async () => {
      result.current(hostNode)
    })
    expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(92, null)
  })
})
