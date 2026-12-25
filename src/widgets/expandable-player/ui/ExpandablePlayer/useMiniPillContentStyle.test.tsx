import { renderHook } from '@testing-library/react-native'
import { Dimensions, Platform } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { isTVPlatform } from 'shared/lib/tv'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'
import { useMiniPillContentStyle } from './useMiniPillContentStyle'

const TAB_BAR_HEIGHT = 98
const BOTTOM_PADDING = 20
let mockWindowHeight = 800
let mockWindowWidth = 400

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => BOTTOM_PADDING,
}))

type StyleWorklet = () => {
  opacity: number
  transform?: Array<{ translateY: number }>
}

const worklets: StyleWorklet[] = []
const progressRef: { current: null | SharedValue<number> } = { current: null }
const readProgress = (): null | SharedValue<number> => progressRef.current

const expectedFlight = () => {
  const fullScreenHeight = Math.min(Dimensions.get('screen').height, mockWindowHeight)
  const contentWidth =
    Platform.OS === 'web' ? mockWindowWidth : Math.min(mockWindowWidth, mockWindowHeight)
  const isWideLayout = getIsWideLayoutSync(mockWindowWidth, fullScreenHeight, isTVPlatform())

  return getExpandArtworkFlight({
    barProgress: oneLineBarMorphDriver.progress.value,
    contentWidth,
    fullScreenHeight,
    fullSize: getFullscreenArtworkSize(mockWindowWidth),
    isWideLayout,
    middleAreaHeight: getFullscreenMiddleArea(
      { height: fullScreenHeight, width: mockWindowWidth },
      BOTTOM_PADDING,
      1,
    ).height,
    miniCenterXOffset: getMiniArtworkCenterXOffset(isWideLayout),
    miniSize: getMiniArtworkSize(isWideLayout),
    screenWidth: mockWindowWidth,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: BOTTOM_PADDING,
  })
}

const renderStyle = async (initialProgress: number) => {
  worklets.length = 0
  progressRef.current = null

  await renderHook(() => {
    const progress = useSharedValue(initialProgress)
    progressRef.current = progress

    return useMiniPillContentStyle(progress, TAB_BAR_HEIGHT)
  })

  const progress = readProgress()
  const worklet = worklets.at(-1)
  if (!progress || !worklet) throw new Error('pill content style was not exposed')

  return { progress, worklet }
}

describe('useMiniPillContentStyle', () => {
  beforeEach(() => {
    mockWindowWidth = 400
    mockWindowHeight = 800
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('fades the pill content out smoothly over the early expand window', async () => {
    const { progress, worklet } = await renderStyle(0)

    expect(worklet().opacity).toBe(1)
    progress.value = 0.075
    expect(worklet().opacity).toBeCloseTo(0.5, 10)
    progress.value = 0.15
    expect(worklet().opacity).toBe(0)
    progress.value = 0.6
    expect(worklet().opacity).toBe(0)
  })

  test('keeps the first drag frame visible instead of vanishing', async () => {
    const { progress, worklet } = await renderStyle(0)

    progress.value = 0.02
    expect(worklet().opacity).toBeGreaterThan(0.8)
  })

  test('reverses smoothly on collapse', async () => {
    const { progress, worklet } = await renderStyle(0.5)

    expect(worklet().opacity).toBe(0)
    progress.value = 0.075
    expect(worklet().opacity).toBeCloseTo(0.5, 10)
    progress.value = 0
    expect(worklet().opacity).toBe(1)
  })

  test('rides the sheet upward with the cover during the early flight', async () => {
    const { progress, worklet } = await renderStyle(0)
    const flight = expectedFlight()

    progress.value = 0.05
    expect(worklet().transform).toEqual([{ translateY: -flight.sheetTop * 0.05 }])
  })

  test('rides the wide sheet by its own rest height', async () => {
    mockWindowWidth = 1024
    const { progress, worklet } = await renderStyle(0)
    const flight = expectedFlight()

    progress.value = 0.05
    expect(worklet().transform).toEqual([{ translateY: -flight.sheetTop * 0.05 }])
  })
})
