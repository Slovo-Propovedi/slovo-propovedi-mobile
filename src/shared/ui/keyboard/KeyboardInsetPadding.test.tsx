import { screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { renderWithProviders } from '../../mocks'
import { keyboardBottomInsetSv } from '../layout/lib/keyboardInset'
import { KeyboardInsetPadding } from './KeyboardInsetPadding'

const WRAPPER_TEST_ID = 'keyboard-inset-padding'

const getPaddingBottom = () =>
  StyleSheet.flatten(screen.getByTestId(WRAPPER_TEST_ID).props.style)?.paddingBottom

describe('<KeyboardInsetPadding>', () => {
  afterEach(() => {
    keyboardBottomInsetSv.value = 0
  })

  test('grows the content by the current keyboard height', async () => {
    keyboardBottomInsetSv.value = 280

    await renderWithProviders(
      <KeyboardInsetPadding testID={WRAPPER_TEST_ID}>
        <Text>content</Text>
      </KeyboardInsetPadding>,
    )

    expect(getPaddingBottom()).toBe(280)
  })

  test('collapses to zero when the keyboard is hidden', async () => {
    await renderWithProviders(<KeyboardInsetPadding testID={WRAPPER_TEST_ID} />)

    expect(getPaddingBottom()).toBe(0)
  })
})
