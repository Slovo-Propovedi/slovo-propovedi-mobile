import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { getSharedTestCtx, renderHookWithProviders } from '../../mocks/renderWithProviders'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { useFocusTargetRegistration } from '../list-navigation/focusTargets'
import { type ListFocusGate } from '../list-navigation/types'
import { useWebFocusAction } from '../list-navigation/webFocusHooks'
import { createKeyDownEvent } from '../testing/createKeyEvent'
import { useListFocusRows } from './useListFocusRows'

let mockIsDpadPlatform = false

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('../tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

let mockHeaderEscapeTargets: { left?: number; right?: number; up?: number } = {}

jest.mock('../list-navigation/headerFocusEscape', () => ({
  useHeaderFocusEscapeTargets: () => mockHeaderEscapeTargets,
}))

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const ROWS = 2
const ELEMENT_COUNT = ROWS * 2
const NEXT_KEY = 'ArrowDown'
const PREVIOUS_KEY = 'ArrowUp'

const createListRef = () => ({
  current: { scrollToIndex: jest.fn(), scrollToOffset: jest.fn() },
})

const assignNode = (ref: ListFocusGate['rowRef'], node: { focus: jest.Mock; id?: number }) => {
  if (typeof ref === 'function') ref(node as unknown as ViewInstance)
}

const renderRows = ({
  elementCount = ELEMENT_COUNT,
  elementsPerRow = 2 as 1 | 2 | 3,
  enableDpadGate,
  enableHeaderFocusEscape,
  enableSheetChain,
  isScrollSuppressed,
  listRef = createListRef(),
  onContainerFocus,
  restoreFocusOnReturn,
  rowIndexOffset,
  rowStops,
  tabThrough,
}: {
  elementCount?: number
  elementsPerRow?: 1 | 2 | 3
  enableDpadGate?: boolean
  enableHeaderFocusEscape?: boolean
  enableSheetChain?: boolean
  isScrollSuppressed?: () => boolean
  listRef?: ReturnType<typeof createListRef>
  onContainerFocus?: () => void
  restoreFocusOnReturn?: boolean
  rowIndexOffset?: number
  rowStops?: readonly number[]
  tabThrough?: boolean
} = {}) =>
  renderHookWithProviders(() =>
    useListFocusRows({
      elementCount,
      elementsPerRow,
      enableDpadGate,
      enableHeaderFocusEscape,
      enableSheetChain,
      isScrollSuppressed,
      listRef,
      onContainerFocus,
      restoreFocusOnReturn,
      rowIndexOffset,
      rowStops,
      tabThrough,
    }),
  )

const renderRowsWithChainTargets = (
  options: { enableSheetChain?: boolean } & NonNullable<Parameters<typeof renderRows>[0]> = {},
) =>
  renderHookWithProviders(() => {
    const registerPageAction = useFocusTargetRegistration('pageAction')
    const registerMiniPill = useFocusTargetRegistration('miniPill')
    const registerSheetAction = useFocusTargetRegistration('sheetAction')
    const registerSheetControls = useFocusTargetRegistration('sheetControls')
    const registerSheetMenu = useFocusTargetRegistration('sheetMenu')
    const focusPageList = useWebFocusAction('pageList')

    return {
      focusPageList,
      registerMiniPill,
      registerPageAction,
      registerSheetAction,
      registerSheetControls,
      registerSheetMenu,
      rows: useListFocusRows({
        elementCount: options.elementCount ?? ELEMENT_COUNT,
        elementsPerRow: options.elementsPerRow ?? 2,
        enableDpadGate: options.enableDpadGate,
        enableHeaderFocusEscape: options.enableHeaderFocusEscape,
        enableSheetChain: options.enableSheetChain,
        isScrollSuppressed: options.isScrollSuppressed,
        listRef: options.listRef ?? createListRef(),
        onContainerFocus: options.onContainerFocus,
        rowIndexOffset: options.rowIndexOffset,
      }),
    }
  })

describe('useListFocusRows', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  afterEach(() => {
    mockIsDpadPlatform = false
    mockHeaderEscapeTargets = {}
    mockFindNodeHandle.mockReset()
    restorePlatform?.restore()
  })

  test('stays ungated on platforms without a D-pad focus engine', async () => {
    const { result } = await renderRows({ enableDpadGate: true })

    expect(result.current.isFocusGated).toBe(false)
    expect(result.current.getRowFocus(0)).toBeUndefined()
    expect(result.current.containerProps.keyTarget).toBeUndefined()
  })

  describe('on web', () => {
    beforeEach(() => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    })

    test('keeps the first row as the single tab stop before entry', async () => {
      const { result } = await renderRows()

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: false, tabIndex: 0 })
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(-1)
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(-1)
    })

    test('entry focus enters the list onto the first row', async () => {
      const { result } = await renderRows()

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(result.current.getRowFocus(2)?.tabIndex).toBe(-1)
    })

    test('roves a three-stop row through row, menu and the member stop', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ elementCount: 6, elementsPerRow: 3, listRef })
      const row0 = { focus: jest.fn() }
      const menu0 = { focus: jest.fn() }
      const heart0 = { focus: jest.fn() }
      const row1 = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(0)?.rowRef, row0)
      assignNode(result.current.getRowFocus(0)?.menuRef, menu0)
      assignNode(result.current.getRowFocus(0)?.memberStops?.[1]?.ref, heart0)
      assignNode(result.current.getRowFocus(1)?.rowRef, row1)

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(menu0.focus).toHaveBeenCalledTimes(1)
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(0)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(heart0.focus).toHaveBeenCalledTimes(1)
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(-1)
      expect(result.current.getRowFocus(0)?.memberStops?.[1]?.tabIndex).toBe(0)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(row1.focus).toHaveBeenCalledTimes(1)
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(0)
    })

    test('roves heterogeneous rows with per-row stop counts', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({
        elementCount: 4,
        elementsPerRow: 1,
        listRef,
        rowStops: [1, 3],
      })
      const suggestion = { focus: jest.fn() }
      const resultRow = { focus: jest.fn() }
      const heart = { focus: jest.fn() }
      const menu = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(0)?.rowRef, suggestion)
      assignNode(result.current.getRowFocus(1)?.rowRef, resultRow)
      assignNode(result.current.getRowFocus(1)?.menuRef, heart)
      assignNode(result.current.getRowFocus(1)?.memberStops?.[1]?.ref, menu)

      expect(result.current.getRowFocus(0)?.menuRef).toBeUndefined()
      expect(result.current.getRowFocus(1)?.memberStops).toHaveLength(2)

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(resultRow.focus).toHaveBeenCalledTimes(1)
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(0)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(heart.focus).toHaveBeenCalledTimes(1)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(menu.focus).toHaveBeenCalledTimes(1)

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      expect(suggestion.focus).toHaveBeenCalledTimes(1)
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 0,
        viewPosition: 0.5,
      })
    })

    test('roves the focus and scroll through rows and their menus', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ listRef })
      const row0 = { focus: jest.fn() }
      const menu0 = { focus: jest.fn() }
      const row1 = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(0)?.rowRef, row0)
      assignNode(result.current.getRowFocus(0)?.menuRef, menu0)
      assignNode(result.current.getRowFocus(1)?.rowRef, row1)

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })

      // Entry leaves the browser's native focus alone: no follow, no jump.
      expect(row0.focus).not.toHaveBeenCalled()
      expect(listRef.current.scrollToIndex).not.toHaveBeenCalled()

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      // The menu of the first row is its own stop and keeps the row visible.
      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(0)
      expect(menu0.focus).toHaveBeenCalledTimes(1)
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 0,
        viewPosition: 0.5,
      })

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(row1.focus).toHaveBeenCalledTimes(1)
      expect(result.current.getRowFocus(1)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
      })

      expect(menu0.focus).toHaveBeenCalledTimes(2)
    })

    test('enters at the clicked row without scrolling', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ listRef })
      const row1 = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(1)?.rowRef, row1)

      await act(async () => {
        result.current.getRowFocus(1)?.onFocus?.()
      })

      expect(result.current.getRowFocus(1)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(row1.focus).not.toHaveBeenCalled()
      expect(listRef.current.scrollToIndex).not.toHaveBeenCalled()

      // Arrows continue the rove from the element that gained focus: up from
      // the clicked row lands on the previous row's menu stop.
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
      })

      expect(result.current.getRowFocus(0)?.menuTabIndex).toBe(0)
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 0,
        viewPosition: 0.5,
      })
    })

    test('a click on the menu while entered re-anchors the rove without scrolling the list', async () => {
      const listRef = createListRef()
      const { ctx, result } = await renderRows({ listRef })

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })
      listRef.current.scrollToIndex.mockClear()
      // A pointer press disarms keyboard modality before the browser moves focus.
      await act(async () => {
        isKeyboardFocusAtom(ctx, false)
      })
      await act(async () => {
        result.current.getRowFocus(1)?.menuOnFocus?.()
      })

      // The second row's menu is element 3: the rove follows the real focus the
      // click placed there instead of staying on the previously roved map stop.
      expect(ctx.get(result.current.listFocusModel.focusedIndexAtom)).toBe(3)
      expect(result.current.getRowFocus(1)).toMatchObject({
        highlighted: false,
        menuTabIndex: 0,
        tabIndex: -1,
      })
      // Opening a menu from a click must not move the list: no centering scroll.
      expect(listRef.current.scrollToIndex).not.toHaveBeenCalled()
    })

    test('defers the scroll while the owner reports a scroll in control', async () => {
      const listRef = createListRef()
      let isUserScrolling = false
      const { result } = await renderRows({
        isScrollSuppressed: () => isUserScrolling,
        listRef,
      })
      const menu0 = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(0)?.menuRef, menu0)

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      isUserScrolling = true
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      // The rove still takes real focus; only the programmatic scroll waits.
      expect(menu0.focus).toHaveBeenCalledTimes(1)
      expect(listRef.current.scrollToIndex).not.toHaveBeenCalled()
    })

    test('offsets the roved row into the list data index space', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ listRef, rowIndexOffset: 1 })

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      // Row 0 is the second list cell: the offset keeps the header cell in view.
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })
    })

    test('retries a failed scroll by the estimate and then by index', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ listRef })

      jest.useFakeTimers()
      try {
        await act(async () => {
          result.current.handleScrollToIndexFailed({ averageItemLength: 50, index: 4 })
        })

        expect(listRef.current.scrollToOffset).toHaveBeenCalledWith({
          animated: false,
          offset: 200,
        })

        await act(async () => {
          jest.advanceTimersByTime(100)
        })

        expect(listRef.current.scrollToIndex).toHaveBeenCalledWith({
          animated: true,
          index: 4,
          viewPosition: 0.5,
        })
      } finally {
        jest.useRealTimers()
      }
    })

    test('treats a row as one stop when it has no menu', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ elementCount: ROWS, elementsPerRow: 1, listRef })

      expect(result.current.getRowFocus(0)?.menuTabIndex).toBeUndefined()
      expect(result.current.getRowFocus(0)?.menuRef).toBeUndefined()

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(result.current.getRowFocus(1)).toMatchObject({ highlighted: true, tabIndex: 0 })
      expect(listRef.current.scrollToIndex).toHaveBeenLastCalledWith({
        animated: true,
        index: 1,
        viewPosition: 0.5,
      })
    })

    test('does not scroll on the resting index', async () => {
      const listRef = createListRef()
      const { result } = await renderRows({ listRef })

      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
      })

      expect(listRef.current.scrollToIndex).not.toHaveBeenCalled()
    })

    test('ArrowUp at the first row wraps to the last row and stays in the list', async () => {
      const { ctx, result } = await renderRowsWithChainTargets({ enableHeaderFocusEscape: true })
      const pageActionNode = { focus: jest.fn() }

      await act(async () => {
        result.current.registerPageAction(pageActionNode as unknown as ViewInstance)
      })
      await act(async () => {
        result.current.rows.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.rows.containerProps.onKeyDown(createKeyDownEvent(PREVIOUS_KEY))
      })

      expect(pageActionNode.focus).not.toHaveBeenCalled()
      expect(ctx.get(result.current.rows.listFocusModel.enteredAtom)).toBe(true)
      expect(ctx.get(result.current.rows.listFocusModel.focusedIndexAtom)).toBe(3)
    })

    test('ArrowDown at the last row wraps to the first row and stays in the list', async () => {
      const { ctx, result } = await renderRowsWithChainTargets({ enableHeaderFocusEscape: true })
      const miniPillNode = { focus: jest.fn() }

      await act(async () => {
        result.current.registerMiniPill(miniPillNode as unknown as ViewInstance)
      })
      await act(async () => {
        result.current.rows.getRowFocus(0)?.onFocus?.()
      })
      for (let step = 0; step < 4; step += 1)
        await act(async () => {
          result.current.rows.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
        })

      expect(miniPillNode.focus).not.toHaveBeenCalled()
      expect(ctx.get(result.current.rows.listFocusModel.enteredAtom)).toBe(true)
      expect(ctx.get(result.current.rows.listFocusModel.focusedIndexAtom)).toBe(0)
    })

    test('routes controls Down into the list through the web pageList target', async () => {
      const { result } = await renderRowsWithChainTargets()
      const row0 = { focus: jest.fn() }
      assignNode(result.current.rows.getRowFocus(0)?.rowRef, row0)

      await act(async () => {
        result.current.focusPageList?.()
      })

      expect(row0.focus).toHaveBeenCalledTimes(1)
    })

    test('gives every row its own tab stop in the tab-through mode', async () => {
      const { result } = await renderRows({ elementsPerRow: 1, tabThrough: true })

      expect(result.current.getRowFocus(0)?.tabIndex).toBe(0)
      expect(result.current.getRowFocus(1)?.tabIndex).toBe(0)

      await act(async () => {
        result.current.getRowFocus(0)?.onFocus?.()
      })
      await act(async () => {
        result.current.containerProps.onKeyDown(createKeyDownEvent(NEXT_KEY))
      })

      expect(result.current.getRowFocus(1)).toMatchObject({ highlighted: true, tabIndex: 0 })
    })

    test('focuses the remembered row when the screen regains focus', async () => {
      const listRef = createListRef()
      const { rerender, result } = await renderHookWithProviders(
        (props: { isScreenFocused: boolean }) =>
          useListFocusRows({
            elementCount: 3,
            elementsPerRow: 1,
            isScreenFocused: props.isScreenFocused,
            listRef,
            restoreFocusOnReturn: true,
          }),
        { initialProps: { isScreenFocused: true } },
      )
      const row1 = { focus: jest.fn() }
      assignNode(result.current.getRowFocus(1)?.rowRef, row1)

      await act(async () => {
        result.current.getRowFocus(1)?.onFocus?.()
      })
      expect(row1.focus).not.toHaveBeenCalled()

      await rerender({ isScreenFocused: false })
      await rerender({ isScreenFocused: true })

      expect(row1.focus).toHaveBeenCalledTimes(1)
    })
  })

  describe('on an Android D-pad platform', () => {
    beforeEach(() => {
      mockIsDpadPlatform = true
      isKeyboardFocusAtom(getSharedTestCtx(), true)
    })

    const enterList = async (
      keyTarget: { onPressIn?: () => void; onPressOut?: () => void } | undefined,
    ) => {
      await act(async () => {
        keyTarget?.onPressIn?.()
        keyTarget?.onPressOut?.()
      })
    }

    test('is inert without the opt-in gate', async () => {
      const { result } = await renderRows()

      expect(result.current.isFocusGated).toBe(false)
      expect(result.current.getRowFocus(0)).toBeUndefined()
      expect(result.current.containerProps.keyTarget).toBeUndefined()
    })

    test('keeps rows and menus unfocusable until the container is activated', async () => {
      const { result } = await renderRows({ enableDpadGate: true })

      expect(result.current.isFocusGated).toBe(true)
      expect(result.current.getRowFocus(0)).toMatchObject({
        highlighted: false,
        native: { focusable: false },
        nativeMenu: { focusable: false },
      })
      expect(result.current.containerProps.keyTarget).toMatchObject({
        focusable: true,
        hasTVPreferredFocus: false,
      })
    })

    test('wires the pre-entry container to the header islands for arrow escape', async () => {
      mockHeaderEscapeTargets = { left: 11, right: 22, up: 11 }
      const { result } = await renderRows({
        enableDpadGate: true,
        enableHeaderFocusEscape: true,
      })

      expect(result.current.containerProps.keyTarget).toMatchObject({
        nextFocusLeft: 11,
        nextFocusRight: 22,
        nextFocusUp: 11,
      })
    })

    test('leaves the container without header escape wiring unless opted in', async () => {
      mockHeaderEscapeTargets = { left: 11, right: 22, up: 11 }
      const { result } = await renderRows({ enableDpadGate: true })

      expect(result.current.containerProps.keyTarget?.nextFocusUp).toBeUndefined()
      expect(result.current.containerProps.keyTarget?.nextFocusLeft).toBeUndefined()
      expect(result.current.containerProps.keyTarget?.nextFocusRight).toBeUndefined()
    })

    test('wires the vertical chain to page actions and the mini pill', async () => {
      mockFindNodeHandle.mockImplementation(node => (node as { id?: number } | null)?.id ?? null)
      mockHeaderEscapeTargets = { left: 11, right: 22, up: 11 }
      const { result } = await renderRowsWithChainTargets({
        enableDpadGate: true,
        enableHeaderFocusEscape: true,
      })

      await act(async () => {
        result.current.registerPageAction({ id: 70 } as unknown as ViewInstance)
        result.current.registerMiniPill({ id: 80 } as unknown as ViewInstance)
      })

      expect(result.current.rows.containerProps.keyTarget).toMatchObject({
        nextFocusDown: 80,
        nextFocusUp: 70,
      })
    })

    test('routes the unentered container Up into the sheet chrome targets', async () => {
      mockFindNodeHandle.mockImplementation(node => (node as { id?: number } | null)?.id ?? null)
      const { result } = await renderRowsWithChainTargets({
        enableDpadGate: true,
        enableSheetChain: true,
      })

      await act(async () => {
        result.current.registerSheetAction({ id: 91 } as unknown as ViewInstance)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusUp).toBe(91)

      await act(async () => {
        result.current.registerSheetMenu({ id: 92 } as unknown as ViewInstance)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusUp).toBe(92)

      await act(async () => {
        result.current.registerSheetMenu(null)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusUp).toBe(91)
    })

    test('routes the sheet container Down into the fullscreen controls when opted in', async () => {
      mockFindNodeHandle.mockImplementation(node => (node as { id?: number } | null)?.id ?? null)
      const { result } = await renderRowsWithChainTargets({
        enableDpadGate: true,
        enableSheetChain: true,
      })

      await act(async () => {
        result.current.registerMiniPill({ id: 80 } as unknown as ViewInstance)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusDown).toBe(80)

      await act(async () => {
        result.current.registerSheetControls({ id: 83 } as unknown as ViewInstance)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusDown).toBe(83)

      await act(async () => {
        result.current.registerSheetControls(null)
      })
      expect(result.current.rows.containerProps.keyTarget?.nextFocusDown).toBe(80)
    })

    test('keeps the mini pill Down route for non-sheet lists', async () => {
      mockFindNodeHandle.mockImplementation(node => (node as { id?: number } | null)?.id ?? null)
      const { result } = await renderRowsWithChainTargets({ enableDpadGate: true })

      await act(async () => {
        result.current.registerMiniPill({ id: 80 } as unknown as ViewInstance)
        result.current.registerSheetControls({ id: 83 } as unknown as ViewInstance)
      })

      expect(result.current.rows.containerProps.keyTarget?.nextFocusDown).toBe(80)
    })

    test('keeps the container without an Up route when no action row or header is mounted', async () => {
      const { result } = await renderRowsWithChainTargets({ enableDpadGate: true })

      expect(result.current.rows.containerProps.keyTarget?.nextFocusUp).toBeUndefined()
    })

    test('a lone press-out without a press-in does not enter the list', async () => {
      const { result } = await renderRows({ enableDpadGate: true })

      await act(async () => {
        result.current.containerProps.keyTarget?.onPressOut?.()
      })

      expect(result.current.getRowFocus(0)).toMatchObject({ highlighted: false })
      expect(result.current.containerProps.keyTarget?.focusable).toBe(true)
    })

    test('entering opens the rows and requests focus on the first row', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })

      await enterList(result.current.containerProps.keyTarget)

      expect(result.current.containerProps.keyTarget?.focusable).toBe(false)
      expect(result.current.getRowFocus(0)).toMatchObject({
        highlighted: true,
        native: { focusable: true, hasTVPreferredFocus: true },
      })
      expect(result.current.getRowFocus(0)?.nativeMenu?.focusable).toBe(true)
      expect(result.current.getRowFocus(1)?.native?.hasTVPreferredFocus).toBe(false)
      expect(ctx.get(result.current.listFocusModel.focusRequestAtom)).toBe(0)
    })

    test('a natively focused row becomes the roved element and drops the request', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.getRowFocus(1)?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.focusedIndexAtom)).toBe(2)
      expect(ctx.get(result.current.listFocusModel.focusRequestAtom)).toBeNull()
      expect(result.current.getRowFocus(1)).toMatchObject({
        highlighted: true,
        native: { hasTVPreferredFocus: false },
      })
      expect(result.current.getRowFocus(0)?.highlighted).toBe(false)
    })

    test('drops the row tint on touch without leaving the entered list', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        isKeyboardFocusAtom(ctx, false)
      })

      expect(result.current.getRowFocus(0)).toMatchObject({
        highlighted: false,
        native: { focusable: true },
      })
    })

    test('a natively focused menu stop becomes the roved element', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.getRowFocus(0)?.nativeMenu?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.focusedIndexAtom)).toBe(1)
      expect(result.current.getRowFocus(0)?.highlighted).toBe(false)
    })

    test('leaving the list closes the rows and returns focus to the container', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.listFocusModel.exit(ctx)
      })

      expect(result.current.getRowFocus(0)?.native?.focusable).toBe(false)
      expect(result.current.containerProps.keyTarget).toMatchObject({
        focusable: true,
        hasTVPreferredFocus: true,
      })
    })

    test('shows the container focus ring only while the closed wrapper is focused', async () => {
      const { result } = await renderRows({ enableDpadGate: true })

      expect(result.current.containerProps.keyTarget?.showFocusRing).toBe(false)

      await act(async () => {
        result.current.containerProps.keyTarget?.onFocus?.()
      })
      expect(result.current.containerProps.keyTarget?.showFocusRing).toBe(true)

      await act(async () => {
        result.current.containerProps.keyTarget?.onBlur?.()
      })
      expect(result.current.containerProps.keyTarget?.showFocusRing).toBe(false)
    })

    test('notifies the owner when the unentered container gains focus', async () => {
      const onContainerFocus = jest.fn()
      const { result } = await renderRows({
        enableDpadGate: true,
        onContainerFocus,
      })

      await act(async () => {
        result.current.containerProps.keyTarget?.onFocus?.()
      })

      expect(onContainerFocus).toHaveBeenCalledTimes(1)
    })

    test('exit keeps the escape routes and requests a container focus restore', async () => {
      mockHeaderEscapeTargets = { left: 11, right: 22, up: 11 }
      const { ctx, result } = await renderRows({
        enableDpadGate: true,
        enableHeaderFocusEscape: true,
      })

      expect(result.current.containerProps.keyTarget?.focusRestoreRequest).toBe(false)
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.listFocusModel.exit(ctx)
      })

      expect(result.current.containerProps.keyTarget).toMatchObject({
        focusable: true,
        focusRestoreRequest: true,
        nextFocusLeft: 11,
        nextFocusRight: 22,
        nextFocusUp: 11,
      })
      expect(ctx.get(result.current.listFocusModel.containerFocusedAtom)).toBe(false)

      await act(async () => {
        result.current.containerProps.keyTarget?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.containerFocusedAtom)).toBe(true)
      expect(result.current.containerProps.keyTarget?.focusRestoreRequest).toBe(false)
    })

    test('keeps the container unfocusable when there are no rows to enter', async () => {
      const { result } = await renderRows({ elementCount: 0, enableDpadGate: true })

      // Entry is a no-op for an empty list: a focusable container with nothing
      // to open would swallow D-pad focus and offer a dead OK press.
      expect(result.current.containerProps.keyTarget?.focusable).toBe(false)
    })

    test('treats a menu-less row as one stop', async () => {
      const { ctx, result } = await renderRows({
        elementCount: ROWS,
        elementsPerRow: 1,
        enableDpadGate: true,
      })
      await enterList(result.current.containerProps.keyTarget)

      expect(result.current.getRowFocus(0)?.nativeMenu).toBeUndefined()

      await act(async () => {
        result.current.getRowFocus(1)?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.focusedIndexAtom)).toBe(1)
    })

    test('exposes the native focus handler on the row gate', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.getRowFocus(1)?.native?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.focusedIndexAtom)).toBe(2)
    })

    test('ignores focus bubbling to the wrapper once the list is entered', async () => {
      const { ctx, result } = await renderRows({ enableDpadGate: true })
      await enterList(result.current.containerProps.keyTarget)

      await act(async () => {
        result.current.containerProps.keyTarget?.onFocus?.()
      })

      expect(ctx.get(result.current.listFocusModel.containerFocusedAtom)).toBe(false)
    })

    test('wires a three-stop row chain row → menu → member stop → next row', async () => {
      mockFindNodeHandle.mockImplementation(node => {
        const id = (node as { id?: number } | null)?.id
        return typeof id === 'number' ? id : null
      })
      const { result } = await renderRows({
        elementCount: 6,
        elementsPerRow: 3,
        enableDpadGate: true,
      })
      const row0 = result.current.getRowFocus(0)
      const row1 = result.current.getRowFocus(1)

      await act(async () => {
        assignNode(row0?.rowRef, { focus: jest.fn(), id: 100 })
        assignNode(row0?.menuRef, { focus: jest.fn(), id: 101 })
        assignNode(row0?.memberStops?.[1]?.ref, { focus: jest.fn(), id: 102 })
        assignNode(row1?.rowRef, { focus: jest.fn(), id: 103 })
        assignNode(row1?.menuRef, { focus: jest.fn(), id: 104 })
        assignNode(row1?.memberStops?.[1]?.ref, { focus: jest.fn(), id: 105 })
      })

      expect(result.current.getRowFocus(0)?.native).toMatchObject({
        nextFocusDown: 101,
        nextFocusRight: 101,
        nextFocusUp: 105,
      })
      expect(result.current.getRowFocus(0)?.nativeMenu).toMatchObject({
        nextFocusDown: 102,
        nextFocusLeft: 100,
        nextFocusRight: 102,
        nextFocusUp: 100,
      })
      expect(result.current.getRowFocus(0)?.memberStops?.[1]?.native).toMatchObject({
        focusable: false,
        nextFocusDown: 103,
        nextFocusLeft: 101,
        nextFocusUp: 101,
      })
      expect(result.current.getRowFocus(1)?.native?.nextFocusUp).toBe(102)
      expect(result.current.getRowFocus(1)?.memberStops?.[1]?.native).toMatchObject({
        nextFocusDown: 100,
        nextFocusLeft: 104,
        nextFocusUp: 104,
      })
    })

    test('wires explicit nextFocus routes across the row and menu stops', async () => {
      mockFindNodeHandle.mockImplementation(node => {
        const id = (node as { id?: number } | null)?.id
        return typeof id === 'number' ? id : null
      })
      const { result } = await renderRows({ enableDpadGate: true })
      const row0 = result.current.getRowFocus(0)
      const row1 = result.current.getRowFocus(1)

      expect(row0?.rowRef).toBeDefined()
      expect(row0?.menuRef).toBeDefined()
      expect(row0?.nativeMenu).toBeDefined()

      await act(async () => {
        assignNode(row0?.rowRef, { focus: jest.fn(), id: 100 })
        assignNode(row0?.menuRef, { focus: jest.fn(), id: 101 })
        assignNode(row1?.rowRef, { focus: jest.fn(), id: 102 })
        assignNode(row1?.menuRef, { focus: jest.fn(), id: 103 })
      })

      // Spatial FocusFinder cannot reach a focusable child nested inside the
      // focused row: the explicit chain makes row → ⋯ → next row reachable.
      expect(result.current.getRowFocus(0)?.native).toMatchObject({
        nextFocusDown: 101,
        nextFocusRight: 101,
      })
      // Ribbon ends wrap: the first stop's Up points at the last stop and
      // the last stop's Down points back at the first stop.
      expect(result.current.getRowFocus(0)?.native?.nextFocusUp).toBe(103)
      expect(result.current.getRowFocus(0)?.nativeMenu).toMatchObject({
        nextFocusDown: 102,
        nextFocusLeft: 100,
        nextFocusUp: 100,
      })
      expect(result.current.getRowFocus(1)?.native).toMatchObject({
        nextFocusDown: 103,
        nextFocusRight: 103,
      })
      expect(result.current.getRowFocus(1)?.native?.nextFocusUp).toBe(101)
      expect(result.current.getRowFocus(1)?.nativeMenu).toMatchObject({
        nextFocusLeft: 102,
        nextFocusUp: 102,
      })
      expect(result.current.getRowFocus(1)?.nativeMenu?.nextFocusDown).toBe(100)
    })

    test('wraps a menu-less list at both ends', async () => {
      mockFindNodeHandle.mockImplementation(node => {
        const id = (node as { id?: number } | null)?.id
        return typeof id === 'number' ? id : null
      })
      const { result } = await renderRows({
        elementCount: ROWS,
        elementsPerRow: 1,
        enableDpadGate: true,
      })

      await act(async () => {
        assignNode(result.current.getRowFocus(0)?.rowRef, { focus: jest.fn(), id: 100 })
        assignNode(result.current.getRowFocus(1)?.rowRef, { focus: jest.fn(), id: 101 })
      })

      expect(result.current.getRowFocus(0)?.native).toMatchObject({
        nextFocusDown: 101,
        nextFocusUp: 101,
      })
      expect(result.current.getRowFocus(1)?.native).toMatchObject({
        nextFocusDown: 100,
        nextFocusUp: 100,
      })
    })

    test('keeps the self-clamp until the opposite end tag mounts', async () => {
      mockFindNodeHandle.mockImplementation(node => {
        const id = (node as { id?: number } | null)?.id
        return typeof id === 'number' ? id : null
      })
      const { result } = await renderRows({ enableDpadGate: true })

      await act(async () => {
        assignNode(result.current.getRowFocus(1)?.rowRef, { focus: jest.fn(), id: 102 })
        assignNode(result.current.getRowFocus(1)?.menuRef, { focus: jest.fn(), id: 103 })
      })

      // The first row is not mounted yet: the last stop clamps onto itself.
      expect(result.current.getRowFocus(1)?.nativeMenu?.nextFocusDown).toBe(103)

      await act(async () => {
        assignNode(result.current.getRowFocus(0)?.rowRef, { focus: jest.fn(), id: 100 })
      })

      // Once the opposite end mounts, the route re-resolves to its tag.
      expect(result.current.getRowFocus(1)?.nativeMenu?.nextFocusDown).toBe(100)
      expect(result.current.getRowFocus(0)?.native?.nextFocusUp).toBe(103)
    })
  })
})

describe('useListFocusRows last-focused ordinal persistence', () => {
  beforeEach(() => {
    mockIsDpadPlatform = true
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    mockIsDpadPlatform = false
  })

  test('re-entering the list requests focus on the last focused row', async () => {
    const { result } = await renderRows({ enableDpadGate: true })

    await act(async () => {
      result.current.containerProps.keyTarget?.onPressIn?.()
      result.current.containerProps.keyTarget?.onPressOut?.()
    })
    await act(async () => {
      result.current.getRowFocus(1)?.native?.onFocus?.()
    })
    await act(async () => {
      result.current.listFocusModel.exit(getSharedTestCtx())
    })
    await act(async () => {
      result.current.containerProps.keyTarget?.onPressIn?.()
      result.current.containerProps.keyTarget?.onPressOut?.()
    })

    expect(result.current.getRowFocus(1)).toMatchObject({
      focused: true,
      native: { hasTVPreferredFocus: true },
    })
    expect(result.current.getRowFocus(0)?.focused).toBe(false)
  })

  test('dismissing the list drops the remembered row', async () => {
    const { result } = await renderRows({ enableDpadGate: true })

    await act(async () => {
      result.current.listFocusModel.enter(getSharedTestCtx(), 2)
      result.current.listFocusModel.dismiss(getSharedTestCtx())
    })
    await act(async () => {
      result.current.containerProps.keyTarget?.onPressIn?.()
      result.current.containerProps.keyTarget?.onPressOut?.()
    })

    expect(result.current.getRowFocus(0)).toMatchObject({
      focused: true,
      native: { hasTVPreferredFocus: true },
    })
  })
})
