import { screen } from '@testing-library/react-native'
import { StyleSheet, View } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID, FocusRing } from './FocusRing'

const getRingStyle = (testID = FOCUS_RING_TEST_ID) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style)

describe('<FocusRing>', () => {
  test('draws its stroke outside the wrapped element, above its siblings', async () => {
    await renderWithProviders(
      <View testID='host'>
        <FocusRing radius={8} />
      </View>,
    )

    expect(getRingStyle()).toMatchObject({
      borderWidth: 2,
      bottom: -2,
      left: -2,
      position: 'absolute',
      right: -2,
      top: -2,
      zIndex: 1,
    })
  })

  test('uses the radius of the element it wraps', async () => {
    await renderWithProviders(<FocusRing radius={12} />)

    expect(getRingStyle()).toMatchObject({ borderRadius: 12 })
  })

  test('keeps an explicit frame as the exact ring bounds', async () => {
    await renderWithProviders(
      <FocusRing radius={0} frame={{ height: 320, left: 8, top: 120, width: 600 }} />,
    )

    expect(getRingStyle()).toMatchObject({ height: 320, left: 8, top: 120, width: 600 })
    expect(getRingStyle().right).toBeUndefined()
    expect(getRingStyle().bottom).toBeUndefined()
  })
})
