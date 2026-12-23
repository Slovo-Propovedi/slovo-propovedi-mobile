import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet, Text } from 'react-native'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { MODAL_MIN_WIDTH } from '../modal.styles'
import { DarkTheme, LightTheme } from '../theme/constants'
import { themeModeAtom } from '../theme/model'
import { ConfirmDialog } from './ConfirmDialog'

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

// Platform.OS is read once at module load, so the cap can't be toggled by
// replaceProperty; pin the constant to a numeric value to assert it is applied.
const DESKTOP_COLUMN_WIDTH = 600
jest.mock('../layout/appMaxWidth', () => ({
  ...jest.requireActual('../layout/appMaxWidth'),
  APP_MAX_CONTENT_WIDTH: DESKTOP_COLUMN_WIDTH,
}))

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock

const requireFocusGuide = () => {
  const guide = screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]
  if (!guide) throw new Error('focus guide was not rendered')
  return guide
}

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
    mockedRequestNativeFocus.mockClear()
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

  test('renders a close X that dismisses through the cancel path', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Закрыть' }))

    expect(onCancelMock).toHaveBeenCalledTimes(1)
    expect(onConfirmMock).not.toHaveBeenCalled()
  })

  test('prefers the explicit onEscape handler for the close X', async () => {
    const onEscapeMock = jest.fn()
    await renderWithProviders(<ConfirmDialog {...defaultProps} onEscape={onEscapeMock} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Закрыть' }))

    expect(onEscapeMock).toHaveBeenCalledTimes(1)
    expect(onCancelMock).not.toHaveBeenCalled()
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
    mockedRequestNativeFocus.mockClear()
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('claims initial focus on the confirm action after layout on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const guide = requireFocusGuide()
    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 180, width: 320 } } })

    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]).toBeTruthy()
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

  test('runs the confirm action once for a full OK key gesture', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)
    const confirm = screen.getByRole('button', { name: 'ОК' })

    await fireEvent(confirm, 'pressIn', { nativeEvent: {} })
    await fireEvent(confirm, 'pressOut', { nativeEvent: {} })
    await fireEvent(confirm, 'click', { nativeEvent: {} })

    expect(onConfirmMock).toHaveBeenCalledTimes(1)
  })

  test('claims the initial focus on the confirm action instead of the body on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const guide = requireFocusGuide()

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 180, width: 320 } } })

    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]).toBeTruthy()
  })

  test('keeps the confirm action focused when the body has to scroll on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const guide = requireFocusGuide()
    const scrollView = screen.root?.queryAll(node => node.type === 'RCTScrollView')[0]

    await fireEvent(scrollView as never, 'layout', {
      nativeEvent: { layout: { height: 200, width: 320 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', 320, 900)
    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 180, width: 320 } } })

    expect(scrollView?.props.scrollEnabled).toBe(true)
    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]).toBeTruthy()
  })
})

describe('<ConfirmDialog> width and body scroll contract', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    mockedRequestNativeFocus.mockClear()
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  const findScrollView = () => screen.root?.queryAll(node => node.type === 'RCTScrollView')[0]

  const flattenDialogStyle = () => {
    const dialog = screen.getByText(TITLE).parent?.parent
    return StyleSheet.flatten(dialog?.props.style)
  }

  test('sizes to its content up to the 600 max width column on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const style = flattenDialogStyle()

    expect(style.width).toBeUndefined()
    expect(style.minWidth).toBe(MODAL_MIN_WIDTH)
    expect(style.maxWidth).toBe(DESKTOP_COLUMN_WIDTH)
  })

  test('sizes to its content up to the 600 max width column off TV', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const style = flattenDialogStyle()

    expect(style.width).toBeUndefined()
    expect(style.minWidth).toBe(MODAL_MIN_WIDTH)
    expect(style.maxWidth).toBe(DESKTOP_COLUMN_WIDTH)
  })

  test('sizes the dialog to its content height on TV instead of a fixed height box', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const style = flattenDialogStyle()
    const guide = requireFocusGuide()
    const guideStyle = StyleSheet.flatten(guide.props.style)

    expect(style.height).toBeUndefined()
    expect(style.flex).toBeUndefined()
    expect(style.flexGrow).toBeUndefined()
    expect(style.maxHeight).toBe('85%')
    // The focus scope fills the backdrop so the dialog's percentage cap
    // resolves against the viewport instead of an auto-height wrapper.
    expect(guideStyle.flex).toBe(1)
    expect(guideStyle.width).toBe('100%')
  })

  test('does not let the message body grow the dialog past its content height', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const scrollView = findScrollView()
    const style = StyleSheet.flatten(scrollView?.props.style)

    expect(style.flexGrow).toBe(0)
    expect(style.flexShrink).toBe(1)
  })

  test('keeps the body non-scrolling when the content fits a tall viewport', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const scrollView = findScrollView()
    await fireEvent(scrollView as never, 'layout', {
      nativeEvent: { layout: { height: 640, width: 320 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', 320, 300)

    expect(scrollView?.props.scrollEnabled).toBe(false)
    expect(scrollView?.props.showsVerticalScrollIndicator).toBe(false)
  })

  test('does not scroll or focus the body when the message fits', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const scrollView = findScrollView()
    await fireEvent(scrollView as never, 'layout', {
      nativeEvent: { layout: { height: 200, width: 320 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', 320, 200)

    expect(scrollView?.props.scrollEnabled).toBe(false)
    expect(scrollView?.props.showsVerticalScrollIndicator).toBe(false)
  })

  test('scrolls the body only when the content overflows a height-constrained dialog', async () => {
    await renderWithProviders(<ConfirmDialog {...defaultProps} />)

    const scrollView = findScrollView()
    await fireEvent(scrollView as never, 'layout', {
      nativeEvent: { layout: { height: 200, width: 320 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', 320, 600)

    expect(scrollView?.props.scrollEnabled).toBe(true)
    expect(scrollView?.props.showsVerticalScrollIndicator).toBe(true)

    await fireEvent(scrollView as never, 'contentSizeChange', 320, 200)

    expect(scrollView?.props.scrollEnabled).toBe(false)
    expect(scrollView?.props.showsVerticalScrollIndicator).toBe(false)
  })
})
