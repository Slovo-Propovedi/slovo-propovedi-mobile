import { act } from '@testing-library/react-native'
import { type FlatList, type LayoutChangeEvent } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { usePlaylistScrollToList } from './usePlaylistScrollToList'

const NATIVE_HEADER_HEIGHT = 90
const CONTENT_GAP = 8
const HEADER_HEIGHT = 640
let mockNativeHeaderHeight = NATIVE_HEADER_HEIGHT

jest.mock('expo-router/react-navigation', () => ({
  useHeaderHeight: () => mockNativeHeaderHeight,
}))

beforeEach(() => {
  mockNativeHeaderHeight = NATIVE_HEADER_HEIGHT
})

const layoutEvent = (height: number): LayoutChangeEvent =>
  ({ nativeEvent: { layout: { height, width: 0, x: 0, y: 0 } } }) as unknown as LayoutChangeEvent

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
})
