import { screen } from '@testing-library/react-native'
import { Platform, StyleSheet, View } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID, FocusRing } from './FocusRing'

const getRingStyle = (testID = FOCUS_RING_TEST_ID) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style)

describe('<FocusRing>', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('draws its stroke inside the wrapped element bounds, above its siblings', async () => {
    await renderWithProviders(
      <View testID='host'>
        <FocusRing radius={8} />
      </View>,
    )

    // Inside bounds: a negative-offset ring is clipped by native Android
    // ancestor views, so the ring must not extend outside the host.
    expect(getRingStyle()).toMatchObject({
      borderWidth: 2,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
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

  test('renders nothing while the input modality is disarmed', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), false)

    await renderWithProviders(<FocusRing radius={8} />)

    expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('renders on TV even though no keyboard event armed it', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)

    await renderWithProviders(<FocusRing radius={8} />)

    expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
  })
})
