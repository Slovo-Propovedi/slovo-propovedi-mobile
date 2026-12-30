import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { AppState, type AppStateStatus, Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { withTiming } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { usePersistentSharedValue } from 'shared/mocks/usePersistentSharedValue'
import {
  BAR_CIRCLE_SIZE,
  BAR_EXPANDED_ISLAND_TOP_MARGIN,
  BAR_OUTER_GAP,
  BAR_PILL_ROW_GAP,
  BAR_ROW_MIN_HEIGHT,
  BAR_SIDE_INSET_COLLAPSED,
  BAR_SIDE_INSET_EXPANDED,
  setBarCollapsed,
  TAB_BAR_ISLAND_HEIGHT,
} from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import { MINI_BAR_RESTING_HEAL_DP } from '../lib/getHealedMiniBarRestingStyle'
import { useExpandAnimation } from './useExpandAnimation'

const TAB_BAR_HEIGHT = 98
const EXPANDED_BOTTOM = TAB_BAR_HEIGHT - BAR_EXPANDED_ISLAND_TOP_MARGIN + BAR_PILL_ROW_GAP
const COLLAPSED_BOTTOM = TAB_BAR_HEIGHT - BAR_ROW_MIN_HEIGHT
const COLLAPSED_LEFT = BAR_SIDE_INSET_COLLAPSED + BAR_CIRCLE_SIZE + BAR_OUTER_GAP

type Result = ReturnType<typeof useExpandAnimation>
type Transform = Array<Record<string, number>>

let mockWindowWidth = 400
let mockWindowHeight = 800
const mockListeners: Array<(state: AppStateStatus) => void> = []

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(),
    get: () => ({ height: mockWindowHeight, scale: 2, width: mockWindowWidth }),
    removeEventListener: jest.fn(),
  },
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useNativeFrameInsets: () => null,
  useNativeWindowFrame: () => null,
}))

const rectFromTransform = (transform: Transform) => {
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = transform

  return {
    height: mockWindowHeight * scaleY,
    left: translateX,
    top: translateY,
    width: mockWindowWidth * scaleX,
  }
}

const EXPANDED_PILL = {
  bottom: EXPANDED_BOTTOM,
  right: BAR_SIDE_INSET_EXPANDED,
  width: 400 - BAR_SIDE_INSET_EXPANDED * 2 - MINI_BAR_RESTING_HEAL_DP,
}
const COLLAPSED_PILL = {
  bottom: COLLAPSED_BOTTOM,
  right: COLLAPSED_LEFT,
  width: 400 - COLLAPSED_LEFT * 2 + MINI_BAR_RESTING_HEAL_DP,
}
const EXPANDED_CONTAINER = {
  height: PLAYER_SIZES.miniPlayerHeight,
  left: BAR_SIDE_INSET_EXPANDED,
  top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
  width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
}
const COLLAPSED_CONTAINER = {
  height: PLAYER_SIZES.miniPlayerHeight,
  left: COLLAPSED_LEFT,
  top: 800 - COLLAPSED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
  width: 400 - COLLAPSED_LEFT * 2,
}

beforeEach(() => {
  oneLineBarMorphDriver.reset()
  ;(withTiming as jest.Mock).mockClear()
  mockListeners.length = 0
  mockWindowWidth = 400
  mockWindowHeight = 800
  jest
    .spyOn(Reanimated, 'useSharedValue')
    .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event: string, listener: (state: AppStateStatus) => void) => {
      mockListeners.push(listener)
      return { remove: jest.fn() }
    })
})

afterEach(() => {
  jest.restoreAllMocks()
})

const renderBarFlip = async (initialCollapsed: boolean) => {
  const renders: Result[] = []
  const ctx = createCtx()
  setBarCollapsed(ctx, initialCollapsed)

  const Harness = () => {
    const result = useExpandAnimation(false, TAB_BAR_HEIGHT)
    renders.push(result)
    return <Text testID='harness'>{String(result.progress.value)}</Text>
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

const expectRectClose = (
  rect: { height: number; left: number; top: number; width: number },
  expected: { height: number; left: number; top: number; width: number },
) => {
  expect(rect.height).toBeCloseTo(expected.height, 5)
  expect(rect.left).toBeCloseTo(expected.left, 5)
  expect(rect.top).toBeCloseTo(expected.top, 5)
  expect(rect.width).toBeCloseTo(expected.width, 5)
}

describe('bar-morph settle commit is pixel-neutral', () => {
  test('collapse commits the destination rest in the landing commit (no stale expanded frame)', async () => {
    const landings = await renderBarFlip(false)

    expect(landings.length).toBeGreaterThan(0)
    for (const landing of landings) {
      expect(landing.miniBarRestingStyle).toMatchObject(COLLAPSED_PILL)
      expectRectClose(
        rectFromTransform(landing.restingTransformStyle.transform as Transform),
        COLLAPSED_CONTAINER,
      )
    }
  })

  test('expand commits the destination rest in the landing commit (no stale collapsed frame)', async () => {
    const landings = await renderBarFlip(true)

    expect(landings.length).toBeGreaterThan(0)
    for (const landing of landings) {
      expect(landing.miniBarRestingStyle).toMatchObject(EXPANDED_PILL)
      expectRectClose(
        rectFromTransform(landing.restingTransformStyle.transform as Transform),
        EXPANDED_CONTAINER,
      )
    }
  })

  test('a collapsed bar keeps the collapsed destination rest after settle', async () => {
    const landings = await renderBarFlip(false)
    const last = landings[landings.length - 1]

    expect(last.miniBarRestingStyle).toMatchObject(COLLAPSED_PILL)
    expect(last.miniBarRestingStyle.height).toBe(TAB_BAR_ISLAND_HEIGHT)
  })
})
