import { act, screen } from '@testing-library/react-native'
import { Text as MockText } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { TracksListMenuTrigger } from './TracksListMenuTrigger'

const mockIconSpy = jest.fn()

jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: (props: { name: string }) => {
    mockIconSpy(props)
    return <MockText>{props.name}</MockText>
  },
}))

const DOTS_ICON = 'dots-horizontal'
const PALETTE_TEXT = '#ffffff'

const mockTheme = {
  backdrop: 'rgba(0, 0, 0, 0.5)',
  background: '#fff',
  card: '#f5f5f5',
  icon: '#000',
  onPrimary: '#fff',
  placeholder: '#aaa',
  primary: '#f16031',
  skeleton: '#e0e0e0',
  surface: '#e8e8e8',
  text: '#000',
  textMuted: '#666',
}

const renderTrigger = (isMenuOpen: boolean, variant: 'default' | 'playlist') =>
  renderWithProviders(
    <TracksListMenuTrigger
      theme={mockTheme}
      variant={variant}
      onPress={jest.fn()}
      isMenuOpen={isMenuOpen}
      textColor={PALETTE_TEXT}
    />,
  )

const renderFocusedTrigger = async (props: {
  nextFocusDown?: number
  onFocus?: jest.Mock
  stopFocusPropagation?: boolean
}) => {
  await renderWithProviders(
    <TracksListMenuTrigger
      theme={mockTheme}
      variant='playlist'
      isMenuOpen={false}
      onPress={jest.fn()}
      textColor={PALETTE_TEXT}
      {...props}
    />,
  )

  return screen.getByRole('button', { name: 'Меню трека' })
}

describe('<TracksListMenuTrigger>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
  })

  test('playlist variant tints the open dots with primary', async () => {
    await renderTrigger(true, 'playlist')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.primary, name: DOTS_ICON, size: 26 }),
    )
  })

  test('playlist variant keeps the closed dots on the palette text color', async () => {
    await renderTrigger(false, 'playlist')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: PALETTE_TEXT, name: DOTS_ICON, size: 26 }),
    )
  })

  test('default variant tints the open dots with primary', async () => {
    await renderTrigger(true, 'default')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.primary, name: DOTS_ICON, size: 20 }),
    )
  })

  test('default variant keeps the closed dots muted', async () => {
    await renderTrigger(false, 'default')

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.textMuted, name: DOTS_ICON, size: 20 }),
    )
  })

  test('fades the trigger out while its menu is open (iOS-style morph origin)', async () => {
    await renderTrigger(true, 'default')

    // The IconButton is wrapped in an Animated.View that carries the fade style.
    const button = screen.getByRole('button', { name: 'Меню трека' })
    const wrapper = button.parent
    const style = Array.isArray(wrapper?.props.style)
      ? wrapper?.props.style[0]
      : wrapper?.props.style
    expect(style).toMatchObject({ opacity: 0 })
  })

  test('keeps the trigger fully visible when the menu is closed', async () => {
    await renderTrigger(false, 'default')

    const button = screen.getByRole('button', { name: 'Меню трека' })
    const wrapper = button.parent
    const style = Array.isArray(wrapper?.props.style)
      ? wrapper?.props.style[0]
      : wrapper?.props.style
    expect(style).toMatchObject({ opacity: 1 })
  })

  test('forwards native nextFocus routes to the focusable trigger', async () => {
    const trigger = await renderFocusedTrigger({ nextFocusDown: 102 })

    expect(trigger.props.nextFocusDown).toBe(102)
  })

  test('stops the bubbling focus event so the row stops do not overwrite its ordinal', async () => {
    const onFocus = jest.fn()
    const stopPropagation = jest.fn()
    const trigger = await renderFocusedTrigger({ onFocus, stopFocusPropagation: true })

    await act(async () => {
      trigger.props.onFocus({ stopPropagation })
    })

    expect(stopPropagation).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenCalledTimes(1)
  })

  test('keeps the focus event bubbling when propagation is not requested', async () => {
    const onFocus = jest.fn()
    const stopPropagation = jest.fn()
    const trigger = await renderFocusedTrigger({ onFocus })

    await act(async () => {
      trigger.props.onFocus({ stopPropagation })
    })

    expect(stopPropagation).not.toHaveBeenCalled()
    expect(onFocus).toHaveBeenCalledTimes(1)
  })
})
