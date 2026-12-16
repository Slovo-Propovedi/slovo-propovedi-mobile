import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { DarkTheme, LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { ConfirmDialog } from './ConfirmDialog'

const TITLE = 'Confirm Action'
const MESSAGE = 'Are you sure you want to proceed?'
const MESSAGES = ['First line', 'Second line', 'Third line']
const onCancelMock = jest.fn()
const onConfirmMock = jest.fn()

const defaultProps = {
  message: MESSAGE,
  onCancel: onCancelMock,
  onConfirm: onConfirmMock,
  title: TITLE,
  visible: true,
}

describe('<ConfirmDialog>', () => {
  beforeEach(() => {
    onCancelMock.mockClear()
    onConfirmMock.mockClear()
  })

  test('renders nothing when visible is false', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} visible={false} />)

    expect(screen.queryByText(TITLE)).toBeNull()
  })

  test('renders the title when visible is true', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    expect(screen.getByText(TITLE)).toBeTruthy()
  })

  test('renders the message as text when message is a string', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    expect(screen.getByText(MESSAGE)).toBeTruthy()
  })

  test('renders multiple message lines when message is a string array', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} message={MESSAGES} />)

    for (const line of MESSAGES) expect(screen.getByText(line)).toBeTruthy()
  })

  test('shows both cancel and confirm buttons by default', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    expect(screen.getByText('Отмена')).toBeTruthy()
    expect(screen.getByText('ОК')).toBeTruthy()
  })

  test('renders the confirm label in the themed onPrimary color', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    // Accent-filled button: the label must use the theme token (black in the
    // dark theme), never a hardcoded white.
    expect(screen.getByText('ОК')).toHaveStyle({ color: DarkTheme.onPrimary })
  })

  test('keeps the confirm label on the themed onPrimary token in the light theme', async () => {
    const { ctx } = await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    await act(async () => {
      themeModeAtom(ctx, 'light')
    })

    expect(screen.getByText('ОК')).toHaveStyle({ color: LightTheme.onPrimary })
  })

  test('hides the cancel button when hideCancel is true', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} hideCancel />)

    expect(screen.queryByText('Отмена')).toBeNull()
    expect(screen.getByText('ОК')).toBeTruthy()
  })

  test('calls onCancel when cancel button is pressed', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    fireEvent.press(screen.getByText('Отмена'))

    expect(onCancelMock).toHaveBeenCalledTimes(1)
  })

  test('calls onConfirm when confirm button is pressed', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    fireEvent.press(screen.getByText('ОК'))

    expect(onConfirmMock).toHaveBeenCalledTimes(1)
  })

  test('renders a children slot above the buttons', async () => {
    await renderWithProviders(
      <ConfirmDialog {...defaultProps}>
        <Text>Extra content</Text>
      </ConfirmDialog>,
    )

    expect(screen.getByText('Extra content')).toBeTruthy()
    expect(screen.getByText('ОК')).toBeTruthy()
  })
})

describe('<ConfirmDialog> web Escape handling', () => {
  beforeEach(() => {
    onCancelMock.mockClear()
    onConfirmMock.mockClear()
  })

  test('Escape on web closes the dialog via onCancel', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ConfirmDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onCancelMock).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape does not close the dialog when visible is false', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ConfirmDialog {...defaultProps} visible={false} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onCancelMock).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not close the dialog', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ConfirmDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(onCancelMock).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on native does not close the dialog', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      await renderWithProviders(<ConfirmDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onCancelMock).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })

  test('explicit onEscape overrides the default onCancel', async () => {
    const onEscapeMock = jest.fn()
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ConfirmDialog {...defaultProps} onEscape={onEscapeMock} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onEscapeMock).toHaveBeenCalledTimes(1)
      expect(onCancelMock).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})

describe('<ConfirmDialog> TV focus scope', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('arms focus on the first dialog button after layout on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('focus guide was not rendered')
    expect(guide.props.hasTVPreferredFocus).toBe(false)

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 180, width: 320 } } })

    expect(guide.props.hasTVPreferredFocus).toBe(true)
    expect(screen.getByRole('button', { name: 'Отмена' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'ОК' })).toBeTruthy()
  })

  test('renders no focus guide off TV', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    expect(
      screen.root?.queryAll(
        node => node.props.trapFocusUp === true && node.props.autoFocus === true,
      ),
    ).toHaveLength(0)
  })
})
