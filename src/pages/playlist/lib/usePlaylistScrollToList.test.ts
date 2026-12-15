import { act } from '@testing-library/react-native'
import { type FlatList, type FocusEvent, type LayoutChangeEvent, UIManager } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistScrollToList } from './usePlaylistScrollToList'

const NATIVE_HEADER_HEIGHT = 90
const CONTENT_GAP = 8
const HEADER_HEIGHT = 640
const ANCHOR_OFFSET = NATIVE_HEADER_HEIGHT + CONTENT_GAP
const INNER_VIEW_TAG = 501
const BUTTON_TAG = 77
const HIDDEN_WINDOW_Y = 40
const VISIBLE_WINDOW_Y = ANCHOR_OFFSET + 100
const BUTTON_CONTENT_Y = 800
let mockNativeHeaderHeight = NATIVE_HEADER_HEIGHT

jest.mock('expo-router/react-navigation', () => ({
  useHeaderHeight: () => mockNativeHeaderHeight,
}))

beforeEach(() => {
  mockNativeHeaderHeight = NATIVE_HEADER_HEIGHT
})

afterEach(() => {
  delete (UIManager as { measureInWindow?: unknown }).measureInWindow
  delete (UIManager as { measureLayout?: unknown }).measureLayout
})

const layoutEvent = (height: number): LayoutChangeEvent =>
  ({ nativeEvent: { layout: { height, width: 0, x: 0, y: 0 } } }) as unknown as LayoutChangeEvent

const focusEvent = (target: number): FocusEvent => ({ target }) as unknown as FocusEvent

type MeasureCallback = (x: number, y: number, width: number, height: number) => void

const createScrollList = (scrollToOffset: jest.Mock) => ({
  getScrollResponder: () => ({ getInnerViewNode: () => INNER_VIEW_TAG }),
  scrollToOffset,
})

const installMeasureMocks = ({ contentY, windowY }: { contentY: number; windowY: number }) => {
  const measureInWindow = jest.fn((_handle: number, callback: MeasureCallback) => {
    callback(0, windowY, 0, 60)
  })
  const measureLayout = jest.fn(
    (_handle: number, _relative: number, _onFail: () => void, onSuccess: MeasureCallback) => {
      onSuccess(0, contentY, 0, 60)
    },
  )
  Object.assign(UIManager, { measureInWindow, measureLayout })

  return { measureInWindow, measureLayout }
}

describe('usePlaylistScrollToList', () => {
  test('scrolls the first row just below the islands, not under them', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())

    const scrollToOffset = jest.fn()
    await act(async () => {
      result.current.listRef.current = { scrollToOffset } as unknown as FlatList<unknown>
      result.current.handleHeaderLayout(layoutEvent(HEADER_HEIGHT))
    })

    await act(async () => {
      result.current.handleScrollToList()
    })

    expect(scrollToOffset).toHaveBeenCalledWith({
      animated: true,
      offset: HEADER_HEIGHT - (NATIVE_HEADER_HEIGHT + CONTENT_GAP),
    })
  })

  test('never scrolls above the top when the header is shorter than the anchor', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())

    const scrollToOffset = jest.fn()
    await act(async () => {
      result.current.listRef.current = { scrollToOffset } as unknown as FlatList<unknown>
      result.current.handleHeaderLayout(layoutEvent(NATIVE_HEADER_HEIGHT))
    })

    await act(async () => {
      result.current.handleScrollToList()
    })

    expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 0 })
  })

  test('treats an unresolved native header height as zero', async () => {
    mockNativeHeaderHeight = Number.NaN
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())

    const scrollToOffset = jest.fn()
    await act(async () => {
      result.current.listRef.current = { scrollToOffset } as unknown as FlatList<unknown>
      result.current.handleHeaderLayout(layoutEvent(HEADER_HEIGHT))
    })

    await act(async () => {
      result.current.handleScrollToList()
    })

    expect(scrollToOffset).toHaveBeenCalledWith({
      animated: true,
      offset: HEADER_HEIGHT - CONTENT_GAP,
    })
  })

  test('ignores an unresolved header layout height', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())

    const scrollToOffset = jest.fn()
    await act(async () => {
      result.current.listRef.current = { scrollToOffset } as unknown as FlatList<unknown>
      result.current.handleHeaderLayout(layoutEvent(Number.NaN))
    })

    await act(async () => {
      result.current.handleScrollToList()
    })

    expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 0 })
  })

  test('scrolls a focused action button hidden under the tab bar above it', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())
    const scrollToOffset = jest.fn()
    const { measureInWindow, measureLayout } = installMeasureMocks({
      contentY: BUTTON_CONTENT_Y,
      windowY: HIDDEN_WINDOW_Y,
    })

    await act(async () => {
      result.current.listRef.current = createScrollList(
        scrollToOffset,
      ) as unknown as FlatList<unknown>
      result.current.handleActionFocus(focusEvent(BUTTON_TAG))
    })

    expect(measureInWindow).toHaveBeenCalledWith(BUTTON_TAG, expect.any(Function))
    expect(measureLayout).toHaveBeenCalledWith(
      BUTTON_TAG,
      INNER_VIEW_TAG,
      expect.any(Function),
      expect.any(Function),
    )
    expect(scrollToOffset).toHaveBeenCalledWith({
      animated: true,
      offset: BUTTON_CONTENT_Y - ANCHOR_OFFSET,
    })
  })

  test('does not scroll when the focused action button is already fully visible', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())
    const scrollToOffset = jest.fn()
    installMeasureMocks({ contentY: BUTTON_CONTENT_Y, windowY: VISIBLE_WINDOW_Y })

    await act(async () => {
      result.current.listRef.current = createScrollList(
        scrollToOffset,
      ) as unknown as FlatList<unknown>
      result.current.handleActionFocus(focusEvent(BUTTON_TAG))
    })

    expect(scrollToOffset).not.toHaveBeenCalled()
  })

  test('scrolls to the page top when the search button gains focus', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())
    const scrollToOffset = jest.fn()

    await act(async () => {
      result.current.listRef.current = createScrollList(
        scrollToOffset,
      ) as unknown as FlatList<unknown>
      result.current.handleSearchFocus()
    })

    expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 0 })
  })

  test('drops a late action measurement when the list scroll takes over', async () => {
    const { result } = await renderHookWithProviders(() => usePlaylistScrollToList())
    const scrollToOffset = jest.fn()
    let finishMeasureLayout: MeasureCallback | undefined
    Object.assign(UIManager, {
      measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
        callback(0, HIDDEN_WINDOW_Y, 0, 60)
      }),
      measureLayout: jest.fn(
        (_handle: number, _relative: number, _onFail: () => void, onSuccess: MeasureCallback) => {
          finishMeasureLayout = onSuccess
        },
      ),
    })

    await act(async () => {
      result.current.listRef.current = createScrollList(
        scrollToOffset,
      ) as unknown as FlatList<unknown>
      result.current.handleActionFocus(focusEvent(BUTTON_TAG))
      result.current.handleScrollToList()
    })
    scrollToOffset.mockClear()

    await act(async () => {
      finishMeasureLayout?.(0, BUTTON_CONTENT_Y, 0, 60)
    })

    expect(scrollToOffset).not.toHaveBeenCalled()
  })
})
