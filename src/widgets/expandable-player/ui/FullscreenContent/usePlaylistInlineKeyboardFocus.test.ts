import { act } from '@testing-library/react-native'
import { type FlatList, Platform, type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createKeyDownEvent } from 'shared/lib/testing'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { type QueueItem } from './playlistQueueData'
import { usePlaylistInlineKeyboardFocus } from './usePlaylistInlineKeyboardFocus'

const ROW_COUNT = 3
const TAB_KEY = 'Tab'
const NEXT_KEY = 'ArrowDown'

const createListRef = () =>
  ({
    current: { scrollToIndex: jest.fn(), scrollToOffset: jest.fn() },
  }) as unknown as React.RefObject<FlatList<QueueItem> | null>

const renderFocus = ({
  isUserScrolling = () => false,
  listRef = createListRef(),
  sheetContainerRef,
}: {
  isUserScrolling?: () => boolean
  listRef?: React.RefObject<FlatList<QueueItem> | null>
  sheetContainerRef?: React.RefObject<null | ViewInstance>
} = {}) =>
  renderHookWithProviders(() =>
    usePlaylistInlineKeyboardFocus({
      isUserScrolling,
      listRef,
      rowCount: ROW_COUNT,
      sheetContainerRef,
    }),
  )

describe('usePlaylistInlineKeyboardFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    restorePlatform?.restore()
  })

  test('stays ungated outside the web platform', async () => {
    const { result } = await renderFocus()

    expect(result.current.getRowFocus(0)).toBeUndefined()
  })

  test('publishes the list container node into the sheet container ref for the web handoff', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const sheetContainerRef = { current: null as null | ViewInstance }
    const { result } = await renderFocus({ sheetContainerRef })
    const containerNode = { testId: 'wide-panel-list' } as unknown as ViewInstance

    await act(async () => {
      result.current.containerProps.ref?.(containerNode)
    })

    expect(sheetContainerRef.current).toBe(containerNode)
  })

  describe('on web', () => {
    beforeEach(() => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    })

    test('keeps the first queue row as the single tab stop before entry', async () => {
      const { result } = await renderFocus()

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: false, tabIndex: 0 })
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(-1)
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(-1)
    })

    test('entry focus enters the queue without a scroll jump', async () => {
      const listRef = createListRef()
      const { result } = await renderFocus({ listRef })

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(listRef.current?.scrollToIndex).not.toHaveBeenCalled()
    })

    test('a click entry starts the rove on the clicked row', async () => {
      const listRef = createListRef()
      const { result } = await renderFocus({ listRef })

      await act(async () => {
        result.current.getRowFocus(2)?.onFocus?.()
      })

      expect(result.current.getRowFocus(2)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(listRef.current?.scrollToIndex).not.toHaveBeenCalled()
    })

    test('roves across rows and their menus in the list data index space', async () => {
      const listRef = createListRef()
      const { result } = await renderFocus({ listRef })

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      // Row 0 is list cell 0, but data cell 1: the header item is accounted for.
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(0)
      expect(listRef.current?.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(result.current.getRowFocus(1)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(listRef.current?.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 2,
        viewPosition: 0.5,
      })
    })

    test('Tab while entered exits the queue', async () => {
      const { result } = await renderFocus()

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(TAB_KEY))
      })

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: false, tabIndex: 0 })
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(-1)
    })

    test('defers the rove scroll while the finger or a fling owns the list', async () => {
      const listRef = createListRef()
      const { result } = await renderFocus({ isUserScrolling: () => true, listRef })

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(0)
      expect(listRef.current?.scrollToIndex).not.toHaveBeenCalled()
    })

    test('retries a scroll failure on the failed row', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] })

      try {
        const listRef = createListRef()
        const { result } = await renderFocus({ listRef })

        await act(async () => {
          result.current.handleScrollToIndexFailed({ averageItemLength: 50, index: 7 })
        })

        expect(listRef.current?.scrollToOffset).toHaveBeenCalledWith({
          animated: false,
          offset: 350,
        })

        await act(async () => {
          jest.advanceTimersByTime(100)
        })

        expect(listRef.current?.scrollToIndex).toHaveBeenLastCalledWith({
          animated: true,
          index: 7,
          viewPosition: 0.5,
        })
      } finally {
        jest.useRealTimers()
      }
    })
  })
})
