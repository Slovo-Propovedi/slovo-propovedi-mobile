import { render, screen } from '@testing-library/react-native'
import { Platform, processColor } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { getGlassBorder, getGlassFill, getGlassWash, GLASS } from 'shared/ui'
import { getGlassCapsuleRadii } from '../../lib/getGlassCapsuleRadii'
import { ExpandFlightProvider } from '../../model/expandFlightContext'
import { FlightGlassCapsule } from './FlightGlassCapsule'

const WIDTH = 400
const HEIGHT = 800

const makeGeometry = () => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(WIDTH),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(HEIGHT),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(WIDTH),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const renderCapsule = async (progressValue: number, isLight = true) => {
  const progress = makeMutable(progressValue)
  const geometry = makeGeometry()
  await render(
    <ExpandFlightProvider value={geometry}>
      <FlightGlassCapsule
        isLight={isLight}
        progress={progress}
        screenWidth={WIDTH}
        fullScreenHeight={HEIGHT}
      />
    </ExpandFlightProvider>,
  )

  return { expected: getGlassCapsuleRadii(progressValue, geometry) }
}

const capsuleRects = () =>
  screen.root?.queryAll(
    instance => typeof instance.props.rx === 'number' && instance.props.width === WIDTH,
  ) ?? []

const expectedFill = (isLight: boolean) =>
  getGlassFill(isLight, Platform.OS === 'android' ? GLASS.android.fillAlphaBoost : 0)

describe('<FlightGlassCapsule>', () => {
  test('renders fullscreen capsule layers with the compensated rx/ry for the current progress', async () => {
    const { expected } = await renderCapsule(0.5)
    const rects = capsuleRects()
    const fills = rects.map(rect => rect.props.fill)

    expect(rects.length).toBeGreaterThan(0)
    for (const rect of rects) {
      expect(rect.props.rx).toBeCloseTo(expected.rx, 9)
      expect(rect.props.ry).toBeCloseTo(expected.ry, 9)
      expect(rect.props.height).toBe(HEIGHT)
    }
    expect(fills).toContainEqual({ payload: processColor(expectedFill(true)), type: 0 })
    expect(fills).toContainEqual({ payload: processColor(getGlassWash(true)), type: 0 })
    expect(fills).toContain(null)
    expect(fills).toContainEqual({ brushRef: 'player-flight-glass-sheen', type: 1 })
    expect(rects.some(rect => rect.props.fill?.type === 1)).toBe(true)
  })

  test('draws the rim hairline as a uniform capsule stroke', async () => {
    await renderCapsule(0.25)
    const rim = capsuleRects().find(rect => rect.props.fill === null)

    expect(rim?.props.stroke).toEqual({ payload: processColor(getGlassBorder(true)), type: 0 })
    expect(rim?.props.strokeWidth).toBe(1)
  })

  test('drops the light-only sheen in the dark theme and uses dark glass colors', async () => {
    await renderCapsule(0.5, false)
    const rects = capsuleRects()
    const fills = rects.map(rect => rect.props.fill)

    expect(fills).toContainEqual({ payload: processColor(expectedFill(false)), type: 0 })
    expect(fills).toContainEqual({ payload: processColor(getGlassWash(false)), type: 0 })
    expect(rects.some(rect => rect.props.fill?.type === 1)).toBe(false)
  })
})
