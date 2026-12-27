import { render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { LightTheme } from 'shared/ui/theme'
import { getFlightSheetRect } from '../../lib/getFlightSheetRect'
import { ExpandFlightProvider } from '../../model/expandFlightContext'
import { FlightGlassLayer } from './FlightGlassLayer'
import { createStyles } from './styles'

const WIDTH = 400
const HEIGHT = 800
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
  blurhash = null,
  mix = 0,
  progressValue,
  settledExpanded = false,
}: {
  blurhash?: null | string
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
        blurhash={blurhash}
        progress={progress}
        flightOpacityStyle={{}}
        currentTheme={LightTheme}
        glassFlightMix={makeMutable(mix)}
        styles={createStyles(LightTheme)}
        settledExpandedSv={makeMutable(settledExpanded)}
      />
    </ExpandFlightProvider>,
  )

  return { expected: getFlightSheetRect(progressValue, geometry) }
}

const backdropOpacity = () =>
  StyleSheet.flatten(screen.getByTestId(BACKDROP_TEST_ID).props.style)?.opacity

describe('<FlightGlassLayer> native sheet surface', () => {
  test.each([0, 0.25, 0.5, 0.75, 1])(
    'lays the flight sheet out in screen space with exact circular corners at p=%p',
    async progressValue => {
      const { expected } = await renderLayer({ progressValue })
      const style = StyleSheet.flatten(screen.getByTestId('flight-glass').props.style)

      expect(style).toMatchObject({
        borderRadius: expected.borderRadius,
        height: expected.height,
        left: expected.left,
        top: expected.top,
        width: expected.width,
      })
    },
  )

  test('does not render an SVG view per frame (pure native layout+borderRadius)', async () => {
    await renderLayer({ progressValue: 0.5 })

    expect(screen.root?.queryAll(node => node.props.clipPath !== undefined)).toHaveLength(0)
    expect(screen.root?.queryAll(node => node.props.rx !== undefined)).toHaveLength(0)
  })
})

describe('<FlightGlassLayer> backdrop opacity (sequenced with the glass handover)', () => {
  test('drives the backdrop opacity from a layer wrapping the backdrop content', async () => {
    await renderLayer({ mix: 0, progressValue: 0 })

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
