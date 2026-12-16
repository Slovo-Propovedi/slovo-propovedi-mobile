import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { SearchBarMicButton } from './SearchBarMicButton'

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return {
    ...actual,
    useTheme: () => ({ currentTheme: actual.LightTheme, isLight: true, themeMode: 'light' }),
  }
})

const MIC_LABEL = 'Голосовой ввод'
const MIC_ICON_SIZE = 32

const getMicGlyphColor = () => {
  const glyph = screen.root?.queryAll(
    instance => StyleSheet.flatten(instance.props.style)?.fontSize === MIC_ICON_SIZE,
  )[0]

  return StyleSheet.flatten(glyph?.props.style)?.color
}

const renderMicButton = async ({
  isListening = false,
  isUnavailable,
}: {
  isListening?: boolean
  isUnavailable?: boolean
} = {}) =>
  render(
    <SearchBarMicButton
      onPress={jest.fn()}
      isListening={isListening}
      isUnavailable={isUnavailable}
    />,
  )

describe('<SearchBarMicButton>', () => {
  test('draws the idle mic with the theme text color', async () => {
    await renderMicButton()

    expect(getMicGlyphColor()).toBe('#000')
  })

  test('draws the unavailable mic with the muted text color', async () => {
    await renderMicButton({ isUnavailable: true })

    expect(getMicGlyphColor()).toBe('#666')
  })

  test('keeps the unavailable mic focusable and ringed on Android', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderWithProviders(
        <SearchBarMicButton isUnavailable isListening={false} onPress={jest.fn()} />,
      )
      const mic = screen.getByLabelText(MIC_LABEL)

      // RN maps accessibilityState.disabled to native setEnabled(false), which
      // drops the mic out of the D-pad focus chain; the unavailable state must
      // stay focusable so the explanation dialog it opens remains reachable.
      expect(mic).not.toBeDisabled()
      expect(mic.props.focusable).not.toBe(false)

      await act(async () => {
        fireEvent(mic, 'focus')
      })
      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('exposes the unavailable mic as inactive to assistive tech', async () => {
    await renderMicButton({ isUnavailable: true })

    expect(screen.getByLabelText(MIC_LABEL)).toBeDisabled()
  })

  test('leaves the available mic active for assistive tech', async () => {
    await renderMicButton()

    expect(screen.getByLabelText(MIC_LABEL)).not.toBeDisabled()
  })

  test('keeps the primary tint while listening even when unavailable', async () => {
    await renderMicButton({ isListening: true, isUnavailable: true })

    expect(getMicGlyphColor()).toBe('#f16031')
  })

  test('keeps a non-focusable mic out of the keyboard tab order', async () => {
    await render(<SearchBarMicButton focusable={false} isListening={false} onPress={jest.fn()} />)

    expect(screen.getByLabelText(MIC_LABEL).props.tabIndex).toBe(-1)
  })

  test('makes a non-focusable mic unfocusable natively', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await render(<SearchBarMicButton focusable={false} isListening={false} onPress={jest.fn()} />)

      expect(screen.getByLabelText(MIC_LABEL).props.focusable).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the unavailable mic tappable so it can explain itself', async () => {
    const onPress = jest.fn()
    await render(<SearchBarMicButton isUnavailable onPress={onPress} isListening={false} />)

    await fireEvent.press(screen.getByLabelText(MIC_LABEL))

    expect(onPress).toHaveBeenCalledTimes(1)
  })
})
