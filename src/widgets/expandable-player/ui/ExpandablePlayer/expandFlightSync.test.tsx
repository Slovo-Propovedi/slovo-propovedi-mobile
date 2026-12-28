import { type ReactNode } from 'react'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { getExpandArtworkSheetRide } from '../../lib/expandArtworkStage'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { useGeometryAnimatedStyles } from '../../model/useGeometryAnimatedStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'
import { useMiniPillContentStyle } from './useMiniPillContentStyle'
import { usePersistentCoverStyle } from './usePersistentCoverStyle'

// The flight is driven only by the provider's channels: these window values
// are deliberately different from the channels below, so a layer still reading
// local render-time dimensions would land on the wrong geometry.
let mockWindowHeight = 700
let mockWindowWidth = 360

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 12,
  useLayoutBaseWidth: () => 360,
}))

jest.mock('../../lib/useMiniPillShiftTranslateY', () => ({
  useMiniPillShiftTranslateY: () => ({ value: 0 }),
}))

type StyleWorklet = () => Record<string, unknown>

const worklets: StyleWorklet[] = []

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(360),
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
})

const expectedFlight = (geometry: ExpandFlightGeometry) => {
  const screenWidth = geometry.screenWidthShared.value
  const fullScreenHeight = geometry.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, geometry.forceWide)
  const wideBottomInset = geometry.wideBottomInsetShared.value
  const middleAreaHeight = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: screenWidth },
    wideBottomInset,
    geometry.fontScaleShared.value,
  ).height
  const fit = getFullscreenArtworkFit({
    fontScale: geometry.fontScaleShared.value,
    insetsLeft: geometry.leftInsetShared.value,
    insetsRight: geometry.rightInsetShared.value,
    insetsTop: geometry.topInsetShared.value,
    middleAreaHeight,
    width: screenWidth,
  })

  return getExpandArtworkFlight({
    barProgress: geometry.barProgress.value,
    contentWidth: geometry.contentWidthShared.value,
    fullCenterX: fit.centerX,
    fullCenterY: fit.centerY,
    fullScreenHeight,
    fullSize: fit.size,
    isWideLayout,
    middleAreaHeight,
    miniCenterXOffset: getMiniArtworkCenterXOffset(isWideLayout),
    miniSize: getMiniArtworkSize(isWideLayout),
    screenWidth,
    tabBarHeight: geometry.tabBarHeightShared.value,
    wideBottomInset,
  })
}

const renderFlight = async (progressValue: number) => {
  const geometry = makeGeometry()
  const progress = makeMutable(progressValue)

  const Wrapper = ({ children }: { children?: ReactNode }) => (
    <ExpandFlightProvider value={geometry}>{children}</ExpandFlightProvider>
  )

  await renderHookWithProviders(
    () => {
      useMiniPillContentStyle(progress)
      usePersistentCoverStyle({
        isQueueSurface: false,
        morphProgress: makeMutable(0),
        progress,
        tabBarHeight: 98,
      })
      useGeometryAnimatedStyles({
        flightGeometry: geometry,
        geometryReapplyTick: makeMutable(0),
        progress,
      })
    },
    { AdditionalWrapper: Wrapper },
  )

  if (worklets.length < 5) throw new Error('flight worklets were not registered')

  return {
    // Registration order: pill content, cover clip, cover pose, container geometry.
    container: worklets[3],
    content: worklets[0],
    cover: worklets[2],
    geometry,
  }
}

const expectedCoverStyle = (
  flight: ReturnType<typeof expectedFlight>,
  geometry: ExpandFlightGeometry,
) => {
  const pose = getExpandArtworkLocalPose(0.05, flight, geometry, false)

  return {
    borderRadius: pose.radius,
    opacity: pose.opacity,
    transform: [
      { translateX: pose.translateX },
      { translateY: pose.translateY },
      { scaleX: pose.scaleX },
      { scaleY: pose.scaleY },
    ],
  }
}

const containerTransform = (worklet: StyleWorklet) => {
  const frame = worklet() as { transform?: Array<Record<string, number>> }

  return frame.transform ?? []
}

describe('expand flight geometry channels', () => {
  beforeEach(() => {
    mockWindowHeight = 700
    mockWindowWidth = 360
    worklets.length = 0
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('content ride, cover pose and container share identical flight inputs', async () => {
    const { container, content, cover, geometry } = await renderFlight(0.05)
    const flight = expectedFlight(geometry)

    expect(content()).toMatchObject({
      transform: [{ translateY: getExpandArtworkSheetRide(0.05, flight) }],
    })
    expect(cover()).toMatchObject(expectedCoverStyle(flight, geometry))
    const transform = containerTransform(container)

    expect(transform[0].translateX).toBeCloseTo(flight.sheetLeft * 0.95, 1)
    expect(transform[1].translateY).toBeCloseTo(flight.sheetTop * 0.95, 1)
  })

  test('a channel change after a collapse moves content, cover and container together', async () => {
    const { container, content, cover, geometry } = await renderFlight(0.05)
    const oldFlight = expectedFlight(geometry)

    // A resize / tab-bar remeasure after mount changes the shared channels
    // without a hook remount: every layer must read the new live geometry.
    geometry.tabBarHeightShared.value = 130
    geometry.fullScreenHeightShared.value = 900
    geometry.screenWidthShared.value = 500
    geometry.contentWidthShared.value = 500
    geometry.wideBottomInsetShared.value = 28

    const liveFlight = expectedFlight(geometry)

    expect(liveFlight.sheetTop).not.toBe(oldFlight.sheetTop)
    expect(content()).toMatchObject({
      transform: [{ translateY: getExpandArtworkSheetRide(0.05, liveFlight) }],
    })
    expect(cover()).toMatchObject(expectedCoverStyle(liveFlight, geometry))
    const transform = containerTransform(container)

    expect(transform[0].translateX).toBeCloseTo(liveFlight.sheetLeft * 0.95, 1)
    expect(transform[1].translateY).toBeCloseTo(liveFlight.sheetTop * 0.95, 1)
  })
})
