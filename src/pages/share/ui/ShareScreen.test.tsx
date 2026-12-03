import { act, fireEvent } from '@testing-library/react-native'
import * as Clipboard from 'expo-clipboard'
import { View as MockView } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { toastAtom } from 'shared/model'
import { SHARE_MESSAGE } from '../lib/constants'
import { type LatestReleaseState } from '../lib/useLatestReleaseUrl'
import { ShareScreen } from './ShareScreen'

const RELEASE_TITLE = 'Релиз 1.2.0'
const RELEASE_ERROR_MESSAGE = 'Не удалось загрузить информацию о релизе'
const COPY_LINK_LABEL = 'Скопировать ссылку'
const SHARE_LINK_LABEL = 'Поделиться ссылкой'

const mockUseLatestReleaseUrl = jest.fn()
const mockRetry = jest.fn()
const mockShareLink = jest.fn()
let mockIsShareSupported = true
const LANDING_URL = 'https://slovo-propovedi.ru/'
const WEB_APP_URL = 'https://app.slovo-propovedi.ru/'
const SHARE_ERROR_MESSAGE = 'Не удалось поделиться. Попробуйте ещё раз'
const RELEASE_URL =
  'https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/releases/latest'

const READY_STATE: LatestReleaseState = {
  release: {
    body: 'Release notes',
    htmlUrl: RELEASE_URL,
    name: RELEASE_TITLE,
    publishedAt: '2026-01-01T00:00:00Z',
    tagName: 'v1.2.0',
    version: '1.2.0',
    zipDownloadUrl: null,
  },
  status: 'ready',
}

jest.mock('../lib/useLatestReleaseUrl', () => ({
  useLatestReleaseUrl: () => mockUseLatestReleaseUrl(),
}))

jest.mock('shared/lib/shareLink', () => ({
  shareLink: (...args: unknown[]) => mockShareLink(...args),
}))

jest.mock('shared/lib/isShareSupported', () => ({
  get isShareSupported() {
    return mockIsShareSupported
  },
}))

jest.mock('react-native-qrcode-svg', () => ({
  __esModule: true,
  default: () => <MockView testID='qr-code' />,
}))

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(),
}))

jest.mock('shared/ui/theme', () => ({
  COLORS: { onPrimary: '#ffffff' },
  FONT_SIZES: { base: 14, lg: 18, md: 16, sm: 12 },
  INDENTS: { high: 24, highest: 32, low: 8, lowest: 4, medium: 16, middle: 12 },
  RADIUSES: { high: 16, low: 8, middle: 12, round: 999 },
  useTheme: () => ({
    currentTheme: {
      background: '#ffffff',
      primary: '#f16031',
      surface: '#f5f5f5',
      text: '#000000',
      textMuted: '#999999',
    },
  }),
}))

describe('<ShareScreen>', () => {
  beforeEach(() => {
    mockRetry.mockClear()
    mockShareLink.mockReset()
    mockIsShareSupported = true
    ;(Clipboard.setStringAsync as jest.Mock).mockReset()
  })

  test('landing section is expanded by default, release section is collapsed', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByTestId, getByText, queryByText } = await renderWithProviders(<ShareScreen />)

    expect(getByText('Сайт')).toBeTruthy()
    expect(getByText(LANDING_URL)).toBeTruthy()
    expect(getByTestId('qr-code')).toBeTruthy()
    expect(getByText('Приложение')).toBeTruthy()
    expect(queryByText(RELEASE_ERROR_MESSAGE)).toBeNull()
  })

  test('pressing the landing header collapses it', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByRole, queryByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Сайт/ }))

    expect(queryByText(LANDING_URL)).toBeNull()
  })

  test('expanding the release section collapses the landing section', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: READY_STATE })

    const { getByRole, queryByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))

    expect(queryByText(LANDING_URL)).toBeNull()
    expect(queryByText(RELEASE_TITLE)).toBeTruthy()
  })

  test('expanding the web app section shows its url and qr code, collapsing the landing section', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByRole, queryByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Веб-версия/ }))

    expect(queryByText(LANDING_URL)).toBeNull()
    expect(queryByText(WEB_APP_URL)).toBeTruthy()
  })

  test('landing copy button copies the landing url and shows feedback', async () => {
    ;(Clipboard.setStringAsync as jest.Mock).mockResolvedValue(true)
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByText(COPY_LINK_LABEL))
    await act(async () => {})

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(`${SHARE_MESSAGE}\n${LANDING_URL}`)
    expect(getByText('Скопировано')).toBeTruthy()
  })

  test('landing share button opens the system share sheet with the landing url', async () => {
    mockShareLink.mockResolvedValue('shared')
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByText(SHARE_LINK_LABEL))
    await act(async () => {})

    expect(mockShareLink).toHaveBeenCalledWith({
      text: `${SHARE_MESSAGE}\n${LANDING_URL}`,
      url: LANDING_URL,
    })
  })

  test('landing share button shows an error toast when sharing fails', async () => {
    mockShareLink.mockResolvedValue('error')
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { ctx, getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByText(SHARE_LINK_LABEL))
    await act(async () => {})

    expect(ctx.get(toastAtom)).toBe(SHARE_ERROR_MESSAGE)
  })

  test('share button is hidden when the platform does not support sharing', async () => {
    mockIsShareSupported = false
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByText, queryByText } = await renderWithProviders(<ShareScreen />)

    expect(queryByText(SHARE_LINK_LABEL)).toBeNull()
    expect(getByText(COPY_LINK_LABEL)).toBeTruthy()
  })

  test('expanding the release section while loading shows no error message', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'loading' } })

    const { getByRole, queryByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))

    expect(queryByText(RELEASE_ERROR_MESSAGE)).toBeNull()
  })

  test('expanding the release section on error shows error message and retry button', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'error' } })

    const { getByRole, getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))

    expect(getByText(RELEASE_ERROR_MESSAGE)).toBeTruthy()
    expect(getByText('Повторить')).toBeTruthy()
  })

  test('retry button calls retry', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: { status: 'error' } })

    const { getByRole, getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))
    await fireEvent.press(getByText('Повторить'))

    expect(mockRetry).toHaveBeenCalledTimes(1)
  })

  test('expanding the release section when ready shows release name, version, url and qr code', async () => {
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: READY_STATE })

    const { getAllByTestId, getByRole, getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))

    expect(getByText(RELEASE_TITLE)).toBeTruthy()
    expect(getByText('Версия 1.2.0')).toBeTruthy()
    expect(getByText(RELEASE_URL)).toBeTruthy()
    expect(getAllByTestId('qr-code')).toHaveLength(1)
  })

  test('release copy button copies release url to clipboard and shows feedback', async () => {
    ;(Clipboard.setStringAsync as jest.Mock).mockResolvedValue(true)
    mockUseLatestReleaseUrl.mockReturnValue({ retry: mockRetry, state: READY_STATE })

    const { getByRole, getByText } = await renderWithProviders(<ShareScreen />)
    await fireEvent.press(getByRole('button', { name: /^Приложение/ }))
    await fireEvent.press(getByText(COPY_LINK_LABEL))
    await act(async () => {})

    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(`${SHARE_MESSAGE}\n${RELEASE_URL}`)
    expect(getByText('Скопировано')).toBeTruthy()
  })
})
