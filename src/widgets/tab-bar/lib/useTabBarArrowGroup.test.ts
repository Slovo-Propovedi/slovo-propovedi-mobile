import { act } from '@testing-library/react-native'
import { createKeyEvent } from 'shared/lib/testing'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useTabBarArrowGroup } from './useTabBarArrowGroup'

const createNode = () => ({ focus: jest.fn(), tabIndex: 0 })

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

  test('clamps on the search pill instead of wrapping to the first tab', async () => {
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

    expect(firstTab.focus).not.toHaveBeenCalled()
    expect(search.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('without a search pill the group ends on the last routed tab', async () => {
    const { result } = await renderTabBarArrowGroup({ hasSearch: false, routeCount: 3 })
    const lastTab = createNode()
    await act(async () => {
      result.current.getItemRef(2)(lastTab)
    })
    const right = createKeyEvent({ key: 'ArrowRight', target: lastTab })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(lastTab.focus).not.toHaveBeenCalled()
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
