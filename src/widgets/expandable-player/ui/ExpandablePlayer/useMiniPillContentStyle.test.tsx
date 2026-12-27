import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { getExpandArtworkSheetRide } from '../../lib/expandArtworkStage'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { useMiniPillContentStyle } from './useMiniPillContentStyle'

type StyleWorklet = () => {
  opacity: number
  transform?: Array<{ translateY: number }>
}

const worklets: StyleWorklet[] = []

const createGeometry = (overrides: Partial<ExpandFlightGeometry> = {}): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(390),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
  ...overrides,
})

const renderStyle = async (initialProgress: number, geometry = createGeometry()) => {
  worklets.length = 0
  const progressRef: { current: null | SharedValue<number> } = { current: null }

  await renderHook(
    () => {
      const nextProgress = makeMutable(initialProgress)
      progressRef.current = nextProgress

      return useMiniPillContentStyle(nextProgress)
    },
    {
      wrapper: ({ children }) => (
        <ExpandFlightProvider value={geometry}>{children}</ExpandFlightProvider>
      ),
    },
  )

  const progress = progressRef.current
  const worklet = worklets.at(-1)
  if (!progress || !worklet) throw new Error('pill content style was not exposed')

  return { geometry, progress, worklet }
}

describe('useMiniPillContentStyle', () => {
  beforeEach(() => {
    worklets.length = 0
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

  test('rides the sheet upward from the shared flight channels', async () => {
    const { geometry, progress, worklet } = await renderStyle(0)
    const flight = getExpandArtworkFlightFromChannels(geometry)

    progress.value = 0.05
    expect(worklet().transform).toEqual([{ translateY: getExpandArtworkSheetRide(0.05, flight) }])
  })

  test('rides the wide sheet from the shared wide channels', async () => {
    const geometry = createGeometry({ screenWidthShared: makeMutable(1024) })
    const { progress, worklet } = await renderStyle(0, geometry)
    const flight = getExpandArtworkFlightFromChannels(geometry)

    progress.value = 0.05
    expect(worklet().transform).toEqual([{ translateY: getExpandArtworkSheetRide(0.05, flight) }])
  })

  test('recomputes the ride when a shared channel changes after mount', async () => {
    const { geometry, progress, worklet } = await renderStyle(0)

    geometry.tabBarHeightShared.value = 130
    geometry.fullScreenHeightShared.value = 900
    const liveFlight = getExpandArtworkFlightFromChannels(geometry)

    progress.value = 0.05
    expect(worklet().transform).toEqual([
      { translateY: getExpandArtworkSheetRide(0.05, liveFlight) },
    ])
  })
})
