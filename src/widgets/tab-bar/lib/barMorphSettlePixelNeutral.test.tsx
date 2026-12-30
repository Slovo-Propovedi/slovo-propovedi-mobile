import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Text } from 'react-native'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { setBarCollapsed, TAB_BAR_ISLAND_HEIGHT } from 'shared/ui/layout'
import { oneLineBarMorphDriver } from '../model/oneLineBarMorphDriver'
import { tabIslandMorphDriver } from '../model/tabIslandMorphDriver'
import { getIslandStyle } from './getIslandStyle'
import { getTabIslandMetrics } from './getTabIslandMetrics'
import { useTabIslandMorph } from './useTabIslandMorph'

const MORPH_INPUT = { baseWidth: 390, hideSearch: false, routeCount: 3 }
const METRICS = getTabIslandMetrics({
  baseWidth: MORPH_INPUT.baseWidth,
  hideSearch: MORPH_INPUT.hideSearch,
  isForceExpanded: false,
  routeCount: MORPH_INPUT.routeCount,
})

type Result = ReturnType<typeof useTabIslandMorph>

beforeEach(() => {
  tabIslandMorphDriver.reset()
  oneLineBarMorphDriver.reset()
  searchFocusMorphDriver.reset()
})

const renderBarFlip = async (initialCollapsed: boolean) => {
  const renders: Result[] = []
  const ctx = createCtx()
  setBarCollapsed(ctx, initialCollapsed)

  const Harness = () => {
    const result = useTabIslandMorph(MORPH_INPUT)
    renders.push(result)
    return <Text testID='harness'>{String(result.settledCollapsed)}</Text>
  }

  const { rerender } = await renderWithProviders(<Harness />, { ctx })
  await act(async () => {
    setBarCollapsed(ctx, !initialCollapsed)
  })
  await rerender(<Harness />)
  const beforeSettle = renders.length
  await act(async () => {
    advanceMorphFrames()
  })

  return renders.slice(beforeSettle)
}

describe('tab-bar settle commit is pixel-neutral', () => {
  test('collapse landing commit carries the circle rest at the flight end pose', async () => {
    const landings = await renderBarFlip(false)
    const target = getIslandStyle(1, { expandedWidth: METRICS.expandedIslandWidth }, 0, 1, false)

    expect(landings.length).toBeGreaterThan(0)
    for (const landing of landings) {
      expect(landing.settledCollapsed).toBe(true)
      expect(landing.settledOneLine).toBe(true)
      expect(landing.restingIslandStyle.width).toBe(target.width)
      expect(landing.restingIslandStyle.height).toBe(target.height)
      expect(landing.restingIslandStyle.opacity).toBe(target.opacity)
      expect(landing.restingContentStyle.paddingLeft).toBe(0)
    }
    expect(landings[landings.length - 1].restingIslandStyle.width).toBe(TAB_BAR_ISLAND_HEIGHT)
  })

  test('expand landing commit carries the expanded row rest at the flight end pose', async () => {
    const landings = await renderBarFlip(true)
    const target = getIslandStyle(0, { expandedWidth: METRICS.expandedIslandWidth }, 0, 0, false)

    expect(landings.length).toBeGreaterThan(0)
    for (const landing of landings) {
      expect(landing.settledCollapsed).toBe(false)
      expect(landing.settledOneLine).toBe(false)
      expect(landing.restingIslandStyle.width).toBe(target.width)
      expect(landing.restingIslandStyle.height).toBe(target.height)
      expect(landing.restingIslandStyle.opacity).toBe(target.opacity)
    }
  })
})
