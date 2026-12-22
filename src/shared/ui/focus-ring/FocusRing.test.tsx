import { act, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, View } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { DarkTheme, LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { BRAND_COLOR } from '../../brand'
import { FOCUS_RING_TEST_ID, FocusRing } from './FocusRing'
import { FocusRingSurfaceProvider } from './focusRingSurface'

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

  test('draws the accent ring on a regular host in the dark theme', async () => {
    await renderWithProviders(<FocusRing radius={8} />)

    expect(getRingStyle().borderColor).toBe(DarkTheme.primary)
  })

  test('draws a white ring on a primary-filled host in the dark theme', async () => {
    await renderWithProviders(<FocusRing radius={8} variant='contrast' />)

    expect(getRingStyle().borderColor).toBe(DarkTheme.text)
    expect(DarkTheme.text).toBe('#fff')
  })

  test('draws a black ring on a primary-filled host in the light theme', async () => {
    const { ctx } = await renderWithProviders(<FocusRing radius={8} variant='contrast' />)

    await act(async () => {
      themeModeAtom(ctx, 'light')
    })

    expect(getRingStyle().borderColor).toBe(LightTheme.text)
    expect(LightTheme.text).toBe('#000')
  })

  test('keeps the accent ring on a regular host in the light theme', async () => {
    const { ctx } = await renderWithProviders(<FocusRing radius={8} />)

    await act(async () => {
      themeModeAtom(ctx, 'light')
    })

    expect(getRingStyle().borderColor).toBe(LightTheme.primary)
  })

  test('draws a white ring on the branded orange surface in both themes', async () => {
    const { ctx } = await renderWithProviders(
      <FocusRingSurfaceProvider backgroundColor={BRAND_COLOR}>
        <FocusRing radius={8} />
      </FocusRingSurfaceProvider>,
    )

    expect(getRingStyle().borderColor).toBe('#fff')

    await act(async () => {
      themeModeAtom(ctx, 'light')
    })

    expect(getRingStyle().borderColor).toBe('#fff')
  })

  test('keeps the accent ring on a regular dark surface', async () => {
    await renderWithProviders(
      <FocusRingSurfaceProvider backgroundColor='#123456'>
        <FocusRing radius={8} />
      </FocusRingSurfaceProvider>,
    )

    expect(getRingStyle().borderColor).toBe(DarkTheme.primary)
  })

  test('keeps the ring geometry while using the contrast color', async () => {
    await renderWithProviders(
      <FocusRing
        radius={12}
        variant='contrast'
        frame={{ height: 48, left: 4, top: 6, width: 120 }}
      />,
    )

    expect(getRingStyle()).toMatchObject({
      borderColor: DarkTheme.text,
      borderRadius: 12,
      borderWidth: 2,
      height: 48,
      left: 4,
      position: 'absolute',
      top: 6,
      width: 120,
      zIndex: 1,
    })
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
