import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { createKeyEvent } from 'shared/lib/testing'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useTabBarArrowGroup } from './useTabBarArrowGroup'

interface TestNode {
  focus: jest.Mock
  id?: number
}

const createNode = (id?: number): TestNode & ViewInstance =>
  ({ focus: jest.fn(), id, tabIndex: 0 }) as unknown as TestNode & ViewInstance

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const renderTabBarArrowGroup = (options: {
  hasSearch: boolean
  isSuspended?: boolean
  routeCount: number
}) => renderHookWithProviders(() => useTabBarArrowGroup(options))

describe('useTabBarArrowGroup', () => {
  test('Left/Right rove from the last routed tab onto the search pill', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: true, routeCount: 3 })
    const tabs = [createNode(), createNode(), createNode()]
    const search = createNode()
    await act(async () => {
      result.current.getItemRef(0)(tabs[0])
      result.current.getItemRef(1)(tabs[1])
      result.current.getItemRef(2)(tabs[2])
      result.current.getItemRef(3)(search)
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: tabs[2] })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(search.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)
    expect(right.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('Left roves from the search pill back onto the routed tabs', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: true, routeCount: 3 })
    const lastTab = createNode()
    const search = createNode()
    await act(async () => {
      result.current.getItemRef(2)(lastTab)
      result.current.getItemRef(3)(search)
    })
    const left = createKeyEvent({ key: 'ArrowLeft', target: search })

    await act(async () => {
      result.current.containerProps.onKeyDown(left)
    })

    expect(lastTab.focus).toHaveBeenCalledTimes(1)
    expect(left.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('wraps from the search pill to the first tab and from the first tab to the search pill', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: true, routeCount: 3 })
    const firstTab = createNode()
    const search = createNode()
    await act(async () => {
      result.current.getItemRef(0)(firstTab)
      result.current.getItemRef(3)(search)
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: search })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(firstTab.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)

    const left = createKeyEvent({ key: 'ArrowLeft', target: firstTab })
    await act(async () => {
      result.current.containerProps.onKeyDown(left)
    })

    expect(search.focus).toHaveBeenCalledTimes(1)
    expect(left.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('without a search pill the group wraps from the last routed tab to the first', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: false, routeCount: 3 })
    const firstTab = createNode()
    const lastTab = createNode()
    await act(async () => {
      result.current.getItemRef(0)(firstTab)
      result.current.getItemRef(2)(lastTab)
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: lastTab })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(firstTab.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('leaves Left/Right untouched while the collapsed bar owns no roving', async () => {
    const { result } = await renderTabBarArrowGroup({
      hasSearch: true,
      isSuspended: true,
      routeCount: 3,
    })
    const first = createNode()
    const second = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(second)
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(second.focus).not.toHaveBeenCalled()
    expect(first.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).not.toHaveBeenCalled()
    expect(right.stopPropagation).not.toHaveBeenCalled()
  })

  test('native routes wrap Left/Right and fall back to self when the opposite end is unmounted', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    mockFindNodeHandle.mockImplementation(node => {
      const id = (node as { id?: number } | null)?.id
      return typeof id === 'number' ? id : null
    })
    try {
      const { result } = await renderTabBarArrowGroup({ hasSearch: true, routeCount: 3 })
      const nodes = [0, 1, 2, 3].map(index => createNode(100 + index))
      await act(async () => {
        nodes.forEach((node, index) => result.current.getItemRef(index)(node))
      })

      expect(result.current.getItemDpadFocus(0)).toEqual({
        nextFocusLeft: 103,
        nextFocusRight: 101,
      })
      expect(result.current.getItemDpadFocus(3)).toEqual({
        nextFocusLeft: 102,
        nextFocusRight: 100,
      })

      await act(async () => {
        result.current.getItemRef(3)(null)
      })

      expect(result.current.getItemDpadFocus(0)).toEqual({
        nextFocusLeft: 100,
        nextFocusRight: 101,
      })
    } finally {
      restorePlatform.restore()
      mockFindNodeHandle.mockReset()
    }
  })

  test('Tab is left to the page cycle so it exits the tab bar', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: true, routeCount: 3 })
    const search = createNode()
    await act(async () => {
      result.current.getItemRef(3)(search)
    })
    const tab = createKeyEvent({ key: 'Tab', target: search })

    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(search.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
    expect(tab.stopPropagation).not.toHaveBeenCalled()
  })
})
