import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistShareModal } from './PlaylistShareModal'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock
const mockQrCodeValue = jest.fn()
const mockFocusDomNode = jest.fn()
let mockIsShareSupported = true

jest.mock('shared/lib/tab-cycle/webTabCycle.dom', () => ({
  focusDomNode: (node: unknown) => mockFocusDomNode(node),
}))

const extractText = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(extractText).join(' ')
  if (value !== null && typeof value === 'object' && 'props' in value)
    return extractText((value as { props: { children?: unknown } }).props.children)
  return ''
}

const nodeText = (instance: unknown): string =>
  extractText((instance as { props?: { children?: unknown } } | null)?.props?.children)

const CLOSE_LABEL = 'Закрыть'

jest.mock('react-native-qrcode-svg', () => {
  const { View } = jest.requireActual('react-native')
  return {
    __esModule: true,
    default: ({ value }: { value: string }) => {
      mockQrCodeValue(value)
      return <View testID='qr-code' />
    },
  }
})

jest.mock('shared/lib/isShareSupported', () => ({
  get isShareSupported() {
    return mockIsShareSupported
  },
}))

jest.mock('features/onboarding', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    OnboardingTarget: ({ children, id }: { children: React.ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{id}</Text>}
        {children}
      </>
    ),
  }
})

const URL = 'https://slovo-propovedi.ru/listen/playlist?playlist=abc-123'
const SHARE_TEXT = 'Поделиться плейлистом'
const COPY_TEXT = 'Копировать ссылку'
const SEND_TEXT = 'Отправить ссылку'
const QR_TEST_ID = 'qr-code'
const MAX_QR_URL_LENGTH = 1000
const DESKTOP_COLUMN_WIDTH = 600
const MODAL_PADDING = 24

jest.mock('shared/ui/layout/appMaxWidth', () => ({
  ...jest.requireActual('shared/ui/layout/appMaxWidth'),
  APP_MAX_CONTENT_WIDTH: DESKTOP_COLUMN_WIDTH,
}))

const renderModal = ({
  onClose = jest.fn(),
  onCopy = jest.fn(),
  onShare = jest.fn(),
  url = URL,
}: {
  onClose?: () => void
  onCopy?: () => void
  onShare?: () => void
  url?: string
} = {}): Promise<void> =>
  renderWithProviders(
    <PlaylistShareModal isVisible url={url} onCopy={onCopy} onClose={onClose} onShare={onShare} />,
  ).then(() => undefined)

describe('<PlaylistShareModal>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockIsShareSupported = true
  })

  test('renders the QR code with the share URL', async () => {
    await renderModal()

    expect(mockQrCodeValue).toHaveBeenCalledWith(URL)
    expect(screen.getByTestId(QR_TEST_ID)).toBeTruthy()
  })

  test('always shows the copy row and calls onCopy when pressed', async () => {
    mockIsShareSupported = false
    const onCopy = jest.fn()

    await renderModal({ onCopy })

    fireEvent.press(screen.getByText(COPY_TEXT))

    expect(onCopy).toHaveBeenCalledTimes(1)
  })

  test('shows the send row when sharing is supported and calls onShare', async () => {
    const onShare = jest.fn()

    await renderModal({ onShare })

    expect(screen.getByText(SEND_TEXT)).toBeTruthy()

    fireEvent.press(screen.getByText(SEND_TEXT))

    expect(onShare).toHaveBeenCalledTimes(1)
  })

  test('hides the send row when sharing is unsupported', async () => {
    mockIsShareSupported = false

    await renderModal()

    expect(screen.queryByText(SEND_TEXT)).toBeNull()
    expect(screen.getByText(COPY_TEXT)).toBeTruthy()
  })

  test('pressing the backdrop calls onClose', async () => {
    const onClose = jest.fn()

    await renderModal({ onClose })

    fireEvent.press(screen.getByTestId('modal-backdrop'))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('hides the QR code beyond the scannable maximum while keeping the rows', async () => {
    await renderModal({ url: 'a'.repeat(MAX_QR_URL_LENGTH + 1) })

    expect(mockQrCodeValue).not.toHaveBeenCalled()
    expect(screen.queryByTestId(QR_TEST_ID)).toBeNull()
    expect(screen.getByText(COPY_TEXT)).toBeTruthy()
    expect(screen.getByText(SEND_TEXT)).toBeTruthy()

    // The column keeps its full width without the QR card, so the left edge
    // does not jump.
    const column = StyleSheet.flatten(screen.getByText(SHARE_TEXT).parent?.parent?.props.style)

    expect(column.width).toBe('100%')
  })

  test('renders the QR code at the maximum URL length boundary', async () => {
    const boundaryUrl = 'a'.repeat(MAX_QR_URL_LENGTH)

    await renderModal({ url: boundaryUrl })

    expect(mockQrCodeValue).toHaveBeenCalledWith(boundaryUrl)
    expect(screen.getByTestId(QR_TEST_ID)).toBeTruthy()
  })

  test('stretches the column, its QR card and rows to the shell inner width', async () => {
    await renderModal()

    const column = screen.getByText(SHARE_TEXT).parent?.parent
    const columnStyle = StyleSheet.flatten(column?.props.style)
    const shellStyle = StyleSheet.flatten(column?.parent?.props.style)
    const qrCardStyle = StyleSheet.flatten(screen.getByTestId(QR_TEST_ID).parent?.props.style)

    expect(columnStyle.width).toBe('100%')
    expect(columnStyle.paddingHorizontal).toBe(MODAL_PADDING)
    expect(columnStyle.paddingTop).toBe(MODAL_PADDING)
    expect(columnStyle.paddingBottom).toBe(MODAL_PADDING)
    expect(columnStyle.alignSelf).toBeUndefined()
    expect(qrCardStyle.width).toBe('100%')
    expect(qrCardStyle.alignItems).toBe('center')
    // The shared shell is full width up to the 600 px desktop column.
    expect(shellStyle.width).toBe('100%')
    expect(shellStyle.maxWidth).toBe(DESKTOP_COLUMN_WIDTH)
    expect(shellStyle.alignSelf).toBe('center')
  })

  test('keeps the title/X row flush with the uniform frame padding', async () => {
    await renderModal()

    const header = StyleSheet.flatten(screen.getByLabelText(CLOSE_LABEL).parent?.props.style)

    expect(header.paddingTop).toBe(0)
    expect(header.paddingHorizontal).toBe(0)
  })

  test('renders the title flush with the column padding', async () => {
    await renderModal()

    const title = StyleSheet.flatten(screen.getByText(SHARE_TEXT).props.style)

    expect(title.paddingHorizontal).toBe(0)
  })

  test('renders the action rows flush with the column edge', async () => {
    await renderModal()

    for (const rowName of [SEND_TEXT, COPY_TEXT]) {
      const row = StyleSheet.flatten(screen.getByText(rowName).parent?.props.style)

      expect(row.paddingHorizontal).toBe(0)
    }
  })

  test('renders a close button that calls onClose', async () => {
    const onClose = jest.fn()

    await renderModal({ onClose })

    await fireEvent.press(screen.getByRole('button', { name: CLOSE_LABEL }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('<PlaylistShareModal> web autofocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockIsShareSupported = true
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('focuses the copy link button, not the close X, when the modal opens', async () => {
    await renderModal()

    await waitFor(() => expect(mockFocusDomNode).toHaveBeenCalledTimes(1))
    const focusedText = nodeText(mockFocusDomNode.mock.calls[0][0])

    expect(focusedText).toContain(COPY_TEXT)
    expect(focusedText).not.toContain(SEND_TEXT)
    expect(focusedText).not.toContain(CLOSE_LABEL)
  })
})

describe('<PlaylistShareModal> TV focus', () => {
  let isTvSpy: jest.SpyInstance
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockIsShareSupported = true
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    restorePlatform.restore()
  })

  test('claims the initial focus on the copy link button instead of the close X', async () => {
    await renderModal()

    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('focus guide was not rendered')

    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 300, width: 300 } } })
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[0][0])).toContain(COPY_TEXT)
    expect(guide.props.hasTVPreferredFocus).toBe(false)
  })
})
