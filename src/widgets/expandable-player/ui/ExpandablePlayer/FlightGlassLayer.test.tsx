import { render, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { getGlassFill, GLASS } from 'shared/ui'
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
  progressValue,
  restingGlassStyle,
}: {
  blurhash?: null | string
  progressValue: number
  restingGlassStyle?: {
    borderBottomLeftRadius: number
    borderBottomRightRadius: number
    borderTopLeftRadius: number
    borderTopRightRadius: number
    height: number
    left: number
    top: number
    width: number
  }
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
        styles={createStyles(LightTheme)}
        restingGlassStyle={restingGlassStyle}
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

describe('<FlightGlassLayer> mid-flight commit defense', () => {
  test('keeps the settled resting rect as a plain fallback after the animated sheet style', async () => {
    const restingGlassStyle = {
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      height: 48,
      left: 25,
      top: 654,
      width: 350,
    }
    await renderLayer({ progressValue: 0.8, restingGlassStyle })
    const style = StyleSheet.flatten(screen.getByTestId('flight-glass').props.style)

    expect(style).toMatchObject({
      borderRadius: 24,
      height: 48,
      left: 25,
      top: 654,
      width: 350,
    })
  })
})

describe('<FlightGlassLayer> backdrop opacity (symmetric crossfade)', () => {
  test('drives the backdrop opacity from a layer wrapping the backdrop content', async () => {
    await renderLayer({ progressValue: 0 })

    expect(backdropOpacity()).toBe(0)
  })

  test('fades the blurhash out progressively with a collapse drag', async () => {
    await renderLayer({ progressValue: 0.8 })
    expect(backdropOpacity()).toBeCloseTo(0.8, 9)

    await renderLayer({ progressValue: 0.3 })
    expect(backdropOpacity()).toBeCloseTo(0.3, 9)

    await renderLayer({ progressValue: 0.05 })
    expect(backdropOpacity()).toBeCloseTo(0.05, 9)
  })

  test('keeps the flight glass tint visible independently of the backdrop opacity', async () => {
    await renderLayer({ progressValue: 0.05 })
    const fill = getGlassFill(true, Platform.OS === 'android' ? GLASS.android.fillAlphaBoost : 0)
    const tint = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.backgroundColor === fill,
    )[0]

    expect(backdropOpacity()).toBeCloseTo(0.05, 9)
    expect(tint).toBeTruthy()
    expect(StyleSheet.flatten(tint?.props.style)?.opacity).not.toBe(0)
  })

  test('hides the backdrop at the collapsed rest', async () => {
    await renderLayer({ progressValue: 0 })

    expect(backdropOpacity()).toBe(0)
  })

  test('keeps the progressive crossfade while expanding and full blurhash at the expanded rest', async () => {
    await renderLayer({ progressValue: 0.3 })
    expect(backdropOpacity()).toBeCloseTo(0.3, 9)

    await renderLayer({ progressValue: 1 })
    expect(backdropOpacity()).toBe(1)
  })
})
