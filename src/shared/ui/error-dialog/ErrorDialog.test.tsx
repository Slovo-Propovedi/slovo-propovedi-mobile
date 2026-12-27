import { act, fireEvent, screen } from '@testing-library/react-native'
import { setStringAsync } from 'expo-clipboard'
import { Text as MockText, Platform } from 'react-native'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { ErrorDialog } from './ErrorDialog'

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock
const mockedSetStringAsync = setStringAsync as jest.MockedFunction<typeof setStringAsync>

jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: { name: string }) => <MockText>{props.name}</MockText>,
}))

const COPY_LABEL = '📋 Копировать'
const COPIED_LABEL = '✓ Скопировано'

const MESSAGE = 'Something went wrong'
const DETAIL = 'Error at line 42'
const onDismissMock = jest.fn()

const defaultProps = {
  detail: DETAIL,
  message: MESSAGE,
  onDismiss: onDismissMock,
  visible: true,
}

const expectedCopyText = `ОШИБКА: ${MESSAGE}\n\nДЕТАЛИ:\n${DETAIL}`

describe('<ErrorDialog>', () => {
  beforeEach(() => {
    onDismissMock.mockClear()
    mockedSetStringAsync.mockClear()
  })

  test('does not render content when visible=false', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} visible={false} />)

    expect(screen.queryByText('Ошибка')).toBeNull()
  })

  test('renders the title when visible=true', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    expect(screen.getByText('Ошибка')).toBeTruthy()
  })

  test('renders the message text', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    expect(screen.getByText(MESSAGE)).toBeTruthy()
  })

  test('renders the detail text', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    expect(screen.getByText(DETAIL)).toBeTruthy()
  })

  test('shows and copies only the app frames of a long stack', async () => {
    const detail = [
      'TypeError: long failure',
      '    at loadPlaylist (src/pages/playlist/ui/PlaylistScreen.tsx:42:7)',
      '    at updateProps (node_modules/react-native/Libraries/Renderer/ReactFabric-dev.js:10:1)',
    ].join('\n')

    await renderWithProviders(<ErrorDialog {...defaultProps} detail={detail} />)

    expect(screen.queryByText(/node_modules/)).toBeNull()
    expect(screen.getByText(/loadPlaylist \(src\/pages\/playlist/)).toBeTruthy()

    await act(async () => {
      fireEvent.press(screen.getByText(COPY_LABEL))
    })

    expect(mockedSetStringAsync).toHaveBeenCalledWith(
      `ОШИБКА: ${MESSAGE}\n\nДЕТАЛИ:\n` +
        'TypeError: long failure\n' +
        'at loadPlaylist (src/pages/playlist/ui/PlaylistScreen.tsx:42:7)',
    )
  })

  test('copy button initially shows copy label', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    expect(screen.getByText(COPY_LABEL)).toBeTruthy()
  })

  test('pressing copy calls setStringAsync with formatted error text', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    await act(async () => {
      fireEvent.press(screen.getByText(COPY_LABEL))
    })

    expect(mockedSetStringAsync).toHaveBeenCalledTimes(1)
    expect(mockedSetStringAsync).toHaveBeenCalledWith(expectedCopyText)
  })

  test('copy button changes to copied label after press', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    await act(async () => {
      fireEvent.press(screen.getByText(COPY_LABEL))
    })

    expect(screen.getByText(COPIED_LABEL)).toBeTruthy()
  })

  test('copy button reverts after 2s timeout', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    jest.useFakeTimers()

    await act(async () => {
      fireEvent.press(screen.getByText(COPY_LABEL))
    })

    expect(screen.getByText(COPIED_LABEL)).toBeTruthy()

    await act(async () => {
      jest.advanceTimersByTime(2000)
    })

    expect(screen.getByText(COPY_LABEL)).toBeTruthy()

    jest.useRealTimers()
  })

  test('close button calls onDismiss', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    fireEvent.press(screen.getByText('Закрыть'))

    expect(onDismissMock).toHaveBeenCalledTimes(1)
  })

  test('close X calls onDismiss', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    fireEvent.press(screen.getByLabelText('Закрыть'))

    expect(onDismissMock).toHaveBeenCalledTimes(1)
  })
})

describe('<ErrorDialog> web Escape handling', () => {
  beforeEach(() => {
    onDismissMock.mockClear()
  })

  test('Escape on web closes the dialog via onDismiss', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ErrorDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onDismissMock).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape does not close the dialog when visible is false', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ErrorDialog {...defaultProps} visible={false} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onDismissMock).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not close the dialog', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<ErrorDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(onDismissMock).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on native does not close the dialog', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      await renderWithProviders(<ErrorDialog {...defaultProps} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onDismissMock).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })
})

describe('<ErrorDialog> TV focus scope', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('claims focus on the primary close button after layout on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('focus guide was not rendered')
    expect(guide.props.hasTVPreferredFocus).toBe(false)

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 240, width: 320 } } })

    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]).toBeTruthy()
  })

  test('renders no focus guide off TV', async () => {
    await renderWithProviders(<ErrorDialog {...defaultProps} />)

    expect(
      screen.root?.queryAll(
        node => node.props.trapFocusUp === true && node.props.autoFocus === true,
      ),
    ).toHaveLength(0)
  })
})
