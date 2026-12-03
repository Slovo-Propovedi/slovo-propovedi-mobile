import { screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { FULLSCREEN_GESTURE_ROOT_TEST_ID, FullscreenOverlay } from './FullscreenOverlay'

describe('<FullscreenOverlay>', () => {
  test('mounts a gesture-handler root inside the native modal', async () => {
    // Regression: a native `Modal` opens its own view hierarchy. Gesture
    // detectors inside it are only dispatched when the content is wrapped in a
    // `GestureHandlerRootView`; without that the sampling pan and the zoom
    // pinch/tap never received a touch, so the fullscreen content looked dead.
    await renderWithProviders(
      <FullscreenOverlay visible onClose={jest.fn()}>
        <Text>fullscreen content</Text>
      </FullscreenOverlay>,
    )

    expect(screen.getByTestId(FULLSCREEN_GESTURE_ROOT_TEST_ID)).toBeTruthy()
  })
})
