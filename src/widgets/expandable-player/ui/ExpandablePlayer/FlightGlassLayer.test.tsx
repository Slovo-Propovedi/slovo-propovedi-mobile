import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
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

jest.mock('./PlayerBackdropContent', () => {
  const { View } = jest.requireActual('react-native')

  return { PlayerBackdropContent: () => <View testID='flight-backdrop' /> }
})

const WIDTH = 400
const HEIGHT = 800
const CLIP_ID = 'player-flight-glass-clip'
const BACKDROP_TEST_ID = 'flight-backdrop'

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

const renderLayer = async ({
  mix = 0,
  progressValue,
  settledExpanded = false,
}: {
  mix?: number
  progressValue: number
  settledExpanded?: boolean
}) => {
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
        glassFlightMix={makeMutable(mix)}
        styles={createStyles(LightTheme)}
        settledExpandedSv={makeMutable(settledExpanded)}
      />
    </ExpandFlightProvider>,
  )

  return { expected: getGlassCapsuleRadii(progressValue, geometry) }
}

const ancestorsOf = (testId: string) => {
  const ancestors: Array<ReturnType<typeof screen.getByTestId>> = []
  let node = screen.getByTestId(testId).parent
  while (node) {
    ancestors.push(node)
    node = node.parent
  }

  return ancestors
}

const backdropOpacity = () =>
  ancestorsOf(BACKDROP_TEST_ID)
    .map(node => StyleSheet.flatten(node.props.style)?.opacity)
    .find(opacity => typeof opacity === 'number')

describe('<FlightGlassLayer> Android clipPath rebuild', () => {
  test('clips with clipRule nonzero so Android rebuilds the clip path from fresh radii', async () => {
    await renderLayer({ progressValue: 0.5 })
    const clipped = screen.root?.queryAll(node => node.props.clipPath === CLIP_ID)[0]

    expect(clipped).toBeTruthy()
    // react-native-svg Android caches a ClipPath's EVENODD group path (mPath)
    // on the first draw and never clears it for an undrawn defs child; the
    // NONZERO branch rebuilds the path from the child rect's current rx/ry.
    expect(clipped?.props.clipRule).toBe(1)
  })
})

describe('<FlightGlassLayer> backdrop clipping', () => {
  test.each([0, 0.25, 0.5, 0.75, 1])(
    'clips the backdrop to the animated capsule radii at p=%p',
    async progressValue => {
      const { expected } = await renderLayer({ progressValue })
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
      expect(ancestorsOf(BACKDROP_TEST_ID).some(node => node.props?.clipPath === CLIP_ID)).toBe(
        true,
      )
    },
  )
})

describe('<FlightGlassLayer> backdrop opacity (native ForeignObject drops child opacity)', () => {
  test('drives the backdrop opacity from a layer wrapping the SVG clip', async () => {
    await renderLayer({ mix: 0, progressValue: 0 })
    const wrapper = ancestorsOf(BACKDROP_TEST_ID).find(node => {
      const opacity = StyleSheet.flatten(node.props.style)?.opacity

      return typeof opacity === 'number'
    })

    expect(wrapper).toBeTruthy()
    expect(backdropOpacity()).toBe(0)
  })

  test('keeps the blurhash visible through a collapse flight and its settle lag', async () => {
    await renderLayer({ mix: 1, progressValue: 0.1, settledExpanded: true })
    expect(backdropOpacity()).toBe(1)

    // The expanded settle mirror has not flipped yet (settle lag): the flight
    // glass still holds the blurhash regardless of the pre-committed layout.
    await renderLayer({ mix: 1, progressValue: 0, settledExpanded: true })
    expect(backdropOpacity()).toBe(1)
  })

  test('releases the backdrop with the blur-glass handover, then at true rest', async () => {
    await renderLayer({ mix: 0.5, progressValue: 0 })
    expect(backdropOpacity()).toBeCloseTo(0.5, 9)

    await renderLayer({ mix: 0, progressValue: 0 })
    expect(backdropOpacity()).toBe(0)
  })

  test('keeps the progressive crossfade while expanding and full blurhash at the expanded rest', async () => {
    await renderLayer({ mix: 1, progressValue: 0.3 })
    expect(backdropOpacity()).toBeCloseTo(0.3, 9)

    // Even when the expanded resting layout was pre-committed (mix already 0),
    // expanding keeps the progressive fade driven by progress.
    await renderLayer({ mix: 0, progressValue: 0.3, settledExpanded: false })
    expect(backdropOpacity()).toBeCloseTo(0.3, 9)

    await renderLayer({ mix: 0, progressValue: 1, settledExpanded: true })
    expect(backdropOpacity()).toBe(1)
  })
})
