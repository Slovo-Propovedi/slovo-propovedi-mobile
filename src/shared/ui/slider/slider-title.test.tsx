import { fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { INDENTS } from '../theme/themed'
import { SLIDER_REST_INSET } from './slider-layout.lib'
import { SliderTitle } from './slider-title'

const TITLE = 'Секция'

const readButtonStyle = () =>
  StyleSheet.flatten(screen.getByRole('button', { name: TITLE }).props.style)

const readTitleTextStyle = () => StyleSheet.flatten(screen.getByTestId('title').props.style)

describe('<SliderTitle/>', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('hugs its content on web and keeps the title text on the rest line', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    // The ring outlines the text+chevron rectangle, not the full-width header.
    expect(readButtonStyle()).toMatchObject({
      alignSelf: 'flex-start',
      marginVertical: -INDENTS.lowest,
      paddingHorizontal: INDENTS.low,
      paddingVertical: INDENTS.lowest,
    })
    // Button padding + text inset add up to the original text position.
    expect(readTitleTextStyle()).toMatchObject({
      paddingLeft: SLIDER_REST_INSET - INDENTS.low,
    })
  })

  test('draws an inset focus ring only while focused on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)
    expect(readButtonStyle()?.outlineStyle).toBeUndefined()

    await fireEvent(screen.getByRole('button', { name: TITLE }), 'focus')

    expect(readButtonStyle()).toMatchObject({
      outlineColor: expect.any(String),
      outlineOffset: -2,
      outlineStyle: 'solid',
      outlineWidth: 2,
    })
  })

  test('keeps the native title layout untouched', async () => {
    await renderWithProviders(<SliderTitle title={TITLE} fontSize={24} />)

    expect(screen.getByRole('button', { name: TITLE }).props.style).toBeUndefined()
    expect(readTitleTextStyle()).toMatchObject({ paddingLeft: SLIDER_REST_INSET })
  })
})
