import { render, screen } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { LightTheme } from 'shared/ui/theme'
import { getGlassCapsuleRadii } from '../../lib/getGlassCapsuleRadii'
import { ExpandFlightProvider } from '../../model/expandFlightContext'
import { FlightGlassLayer } from './FlightGlassLayer'
import { createStyles } from './styles'

jest.mock('./FlightGlassCapsule', () => {
  const { View } = jest.requireActual('react-native')

  return { FlightGlassCapsule: () => <View testID='flight-capsule' /> }
})

jest.mock('./PlayerBackdropSurface', () => {
  const { View } = jest.requireActual('react-native')

  return { PlayerBackdropSurface: () => <View testID='flight-backdrop' /> }
})

const WIDTH = 400
const HEIGHT = 800
const CLIP_ID = 'player-flight-glass-clip'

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
  wideBottomInsetShared: makeMutable(20),
})

const renderLayer = async (progressValue: number) => {
  const progress = makeMutable(progressValue)
  const geometry = makeGeometry()
  await render(
    <ExpandFlightProvider value={geometry}>
      <FlightGlassLayer
        isLight
        blurhash={null}
        progress={progress}
        screenWidth={WIDTH}
        flightGlassStyle={{}}
        flightOpacityStyle={{}}
        currentTheme={LightTheme}
        fullScreenHeight={HEIGHT}
        restingTransformStyle={{}}
        styles={createStyles(LightTheme)}
      />
    </ExpandFlightProvider>,
  )

  return { expected: getGlassCapsuleRadii(progressValue, geometry) }
}

describe('<FlightGlassLayer> backdrop clipping', () => {
  test.each([0, 0.25, 0.5, 0.75, 1])(
    'clips the backdrop to the animated capsule radii at p=%p',
    async progressValue => {
      const { expected } = await renderLayer(progressValue)
      const clipRect = screen.root?.queryAll(
        node =>
          typeof node.props.rx === 'number' &&
          node.props.width === WIDTH &&
          node.props.height === HEIGHT,
      )[0]
      const clipped = screen.root?.queryAll(node => node.props.clipPath === CLIP_ID)[0]

      expect(clipRect).toBeTruthy()
      expect(clipRect?.props.rx).toBeCloseTo(expected.rx, 9)
      expect(clipRect?.props.ry).toBeCloseTo(expected.ry, 9)
      expect(clipped).toBeTruthy()

      let ancestor = screen.getByTestId('flight-backdrop').parent
      let clippedAncestor = false
      while (ancestor) {
        if (ancestor.props?.clipPath === CLIP_ID) clippedAncestor = true
        ancestor = ancestor.parent
      }
      expect(clippedAncestor).toBe(true)
    },
  )
})
