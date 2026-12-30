import { render, screen } from '@testing-library/react-native'
import { processColor, StyleSheet, Text } from 'react-native'
import { PanelEdgeFade } from './index.native'
import { PANEL_FADE_END_SPACER_TEST_ID, PANEL_FADE_GRADIENT_TEST_ID } from './panelFadeMask'

const TEST_ID = 'panel-edge-fade'
const CHILD_TEXT = 'Строка очереди'
const END_INSET = 80
const FADE_HEIGHT = 64

const renderFade = () =>
  render(
    <PanelEdgeFade testID={TEST_ID} endInset={END_INSET} fadeHeight={FADE_HEIGHT}>
      <Text>{CHILD_TEXT}</Text>
    </PanelEdgeFade>,
  )

describe('<PanelEdgeFade /> (native)', () => {
  test('ramps the mask vertically from opaque top to transparent bottom', async () => {
    await renderFade()

    const gradient = screen.getByTestId(PANEL_FADE_GRADIENT_TEST_ID)

    expect(gradient.props.startPoint).toEqual([0.5, 0])
    expect(gradient.props.endPoint).toEqual([0.5, 1])
    expect(gradient.props.colors).toEqual(['#000000', '#00000000'].map(processColor))
  })

  test('places the fade band above the end inset and fills the rest opaque', async () => {
    await renderFade()

    const gradient = screen.getByTestId(PANEL_FADE_GRADIENT_TEST_ID)
    const spacer = screen.getByTestId(PANEL_FADE_END_SPACER_TEST_ID)
    const maskRoot = StyleSheet.flatten(gradient.parent?.props.style)

    expect(StyleSheet.flatten(gradient.props.style)?.height).toBe(FADE_HEIGHT)
    expect(StyleSheet.flatten(spacer.props.style)?.height).toBe(END_INSET)
    expect(maskRoot).toMatchObject({
      bottom: 0,
      flexDirection: 'column',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
  })

  test('renders the masked children inside the panel fade container', async () => {
    await renderFade()

    expect(screen.getByText(CHILD_TEXT)).toBeTruthy()
    expect(screen.getByTestId(TEST_ID)).toBeTruthy()
  })
})
