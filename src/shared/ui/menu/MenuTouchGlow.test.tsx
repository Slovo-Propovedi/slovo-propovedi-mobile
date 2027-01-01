import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { MenuTouchGlow } from './MenuTouchGlow'

const TEST_ID = 'anchored-dropdown-touch-glow'
const GLOW_GRADIENT =
  'radial-gradient(circle closest-side at center, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.13) 40%, rgba(255, 255, 255, 0.09) 65%, rgba(255, 255, 255, 0.04) 85%, rgba(255, 255, 255, 0) 100%)'

const renderGlow = (size = 260) => render(<MenuTouchGlow size={size} style={{ opacity: 1 }} />)

describe('<MenuTouchGlow>', () => {
  test('sizes the glow to the given diameter, kept a circle', async () => {
    const { getByTestId } = await renderGlow(260)

    expect(StyleSheet.flatten(getByTestId(TEST_ID).props.style)).toMatchObject({
      aspectRatio: 1,
      borderRadius: 999,
      width: 260,
    })
  })

  test('paints a full-width soft haze with no hot center', async () => {
    const { getByTestId } = await renderGlow()

    expect(StyleSheet.flatten(getByTestId(TEST_ID).props.style)).toMatchObject({
      backgroundImage: GLOW_GRADIENT,
    })
  })

  test('never captures touches and sits above the surface layers', async () => {
    const { getByTestId } = await renderGlow()
    const glow = getByTestId(TEST_ID)

    expect(glow.props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(glow.props.style)).toMatchObject({
      left: 0,
      position: 'absolute',
      top: 0,
      zIndex: 1,
    })
  })
})
