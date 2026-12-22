import AsyncStorage from '@react-native-async-storage/async-storage'
import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { ENV } from 'shared/config'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { APK_SUGGEST_DISMISSED_KEY, webUpdateModalVisibleAtom } from 'shared/model'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { ApkSuggestModal } from './ApkSuggestModal'

const mockLocationAssign = jest.fn()
const originalLocation = Object.getOwnPropertyDescriptor(window, 'location')

const mockFocusDomNode = jest.fn()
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

const TITLE = 'Установить приложение?'
const REMEMBER_TEXT = 'Больше не показывать'
const INSTALL_TEXT = 'Установить'
const CLOSE_TEXT = 'Закрыть'
const PHONE_FILENAME = 'slovo-propovedi-v0.42.0.apk'
const TV_FILENAME = 'slovo-propovedi-tv-v0.42.0.apk'
const LATEST_RELEASE_PAYLOAD = {
  date: '2026-12-17T12:00:00Z',
  downloadUrl: `/apk/${PHONE_FILENAME}`,
  filename: PHONE_FILENAME,
  sha256: 'a'.repeat(64),
  size: 60_000_000,
  tv: {
    downloadUrl: `/apk/${TV_FILENAME}`,
    filename: TV_FILENAME,
    sha256: 'b'.repeat(64),
    size: 61_000_000,
  },
  version: '0.42.0',
}

const ANDROID_PHONE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
const ANDROID_TV_UA =
  'Mozilla/5.0 (Linux; Android 9; AFTM3 Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0.0.0 Safari/537.36'
const DESKTOP_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'

const originalNavigator = Object.getOwnPropertyDescriptor(global, 'navigator')

const setUserAgent = (userAgent: string) => {
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: { userAgent },
    writable: true,
  })
}

const renderModal = () => renderWithProviders(<ApkSuggestModal />)

const mockLatestRelease = () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    json: async () => LATEST_RELEASE_PAYLOAD,
    ok: true,
  } as Response)
}

const setupWeb = async (userAgent: string) => {
  jest.clearAllMocks()
  await AsyncStorage.clear()
  jest.replaceProperty(Platform, 'OS', 'web')
  webUpdateModalVisibleAtom(getSharedTestCtx(), false)
  setUserAgent(userAgent)
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { assign: mockLocationAssign },
  })
}

const teardown = () => {
  jest.restoreAllMocks()
  if (originalLocation) Object.defineProperty(window, 'location', originalLocation)
  else Reflect.deleteProperty(window, 'location')
  if (originalNavigator) Object.defineProperty(global, 'navigator', originalNavigator)
}

describe('<ApkSuggestModal> gating', () => {
  beforeEach(async () => setupWeb(ANDROID_PHONE_UA))
  afterEach(teardown)

  test('shows on web for an Android phone visitor', async () => {
    const { findByText, getByText } = await renderModal()

    expect(await findByText(TITLE)).toBeTruthy()
    expect(getByText(REMEMBER_TEXT)).toBeTruthy()
    expect(getByText(INSTALL_TEXT)).toBeTruthy()
    expect(getByText(CLOSE_TEXT)).toBeTruthy()
  })

  test('shows on web for an Android TV visitor', async () => {
    setUserAgent(ANDROID_TV_UA)

    const { findByText } = await renderModal()

    expect(await findByText(TITLE)).toBeTruthy()
  })

  test('renders nothing for a desktop visitor', async () => {
    setUserAgent(DESKTOP_UA)

    const { queryByText } = await renderModal()

    expect(queryByText(TITLE)).toBeNull()
  })

  test('renders nothing for an iOS visitor', async () => {
    setUserAgent(IOS_UA)

    const { queryByText } = await renderModal()

    expect(queryByText(TITLE)).toBeNull()
  })

  test('renders nothing on a native platform', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')

    const { queryByText } = await renderModal()

    expect(queryByText(TITLE)).toBeNull()
  })

  test('renders nothing while the web-update modal is visible', async () => {
    webUpdateModalVisibleAtom(getSharedTestCtx(), true)

    const { queryByText } = await renderModal()

    await waitFor(() =>
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(APK_SUGGEST_DISMISSED_KEY),
    )
    expect(queryByText(TITLE)).toBeNull()
  })
})

describe('<ApkSuggestModal> suppression', () => {
  beforeEach(async () => setupWeb(ANDROID_PHONE_UA))
  afterEach(teardown)

  test('stays dismissed when the stored key is true', async () => {
    await AsyncStorage.setItem(APK_SUGGEST_DISMISSED_KEY, 'true')

    const { queryByText } = await renderModal()

    await waitFor(() =>
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(APK_SUGGEST_DISMISSED_KEY),
    )
    expect(queryByText(TITLE)).toBeNull()
  })

  test('closing without the checkbox shows the modal again on the next visit', async () => {
    const first = await renderModal()
    await first.findByText(TITLE)

    await fireEvent.press(first.getByText(CLOSE_TEXT))
    await waitFor(() => expect(first.queryByText(TITLE)).toBeNull())
    expect(await AsyncStorage.getItem(APK_SUGGEST_DISMISSED_KEY)).toBeNull()

    await first.unmount()
    const second = await renderModal()

    expect(await second.findByText(TITLE)).toBeTruthy()
  })

  test('closing with the checkbox suppresses the modal persistently', async () => {
    const first = await renderModal()
    await first.findByText(TITLE)

    await fireEvent.press(first.getByRole('button', { name: REMEMBER_TEXT }))
    expect(first.getByRole('checkbox')).toBeChecked()
    await fireEvent.press(first.getByText(CLOSE_TEXT))
    await waitFor(() =>
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(APK_SUGGEST_DISMISSED_KEY, 'true'),
    )
    expect(await AsyncStorage.getItem(APK_SUGGEST_DISMISSED_KEY)).toBe('true')

    await first.unmount()
    const second = await renderModal()

    await waitFor(() =>
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(APK_SUGGEST_DISMISSED_KEY),
    )
    expect(second.queryByText(TITLE)).toBeNull()
  })
})

describe('<ApkSuggestModal> install action', () => {
  beforeEach(async () => {
    await setupWeb(ANDROID_PHONE_UA)
    mockLatestRelease()
  })
  afterEach(teardown)

  test('downloads the phone APK, keeps the page and closes the modal', async () => {
    const { findByText, getByText, queryByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByText(INSTALL_TEXT))

    await waitFor(() =>
      expect(mockLocationAssign).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/${PHONE_FILENAME}`),
    )
    await waitFor(() => expect(queryByText(TITLE)).toBeNull())
  })

  test('downloads the TV APK for an Android TV visitor', async () => {
    setUserAgent(ANDROID_TV_UA)
    const { findByText, getByText, queryByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByText(INSTALL_TEXT))

    await waitFor(() =>
      expect(mockLocationAssign).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/${TV_FILENAME}`),
    )
    await waitFor(() => expect(queryByText(TITLE)).toBeNull())
  })

  test('downloads the TV APK when the runtime reports a TV platform', async () => {
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const { findByText, getByText, queryByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByText(INSTALL_TEXT))

    await waitFor(() =>
      expect(mockLocationAssign).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/${TV_FILENAME}`),
    )
    await waitFor(() => expect(queryByText(TITLE)).toBeNull())
  })

  test('installing with the checkbox checked also suppresses the modal', async () => {
    const { findByText, getByRole, getByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByRole('button', { name: REMEMBER_TEXT }))
    await fireEvent.press(getByText(INSTALL_TEXT))

    await waitFor(() =>
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(APK_SUGGEST_DISMISSED_KEY, 'true'),
    )
    expect(await AsyncStorage.getItem(APK_SUGGEST_DISMISSED_KEY)).toBe('true')
  })
})

describe('<ApkSuggestModal> install button autofocus and focus ring', () => {
  beforeEach(async () => {
    await setupWeb(ANDROID_PHONE_UA)
    mockFocusDomNode.mockClear()
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })
  afterEach(teardown)

  test('autofocuses the install button when the modal opens', async () => {
    const { findByText } = await renderModal()
    await findByText(TITLE)

    await waitFor(() => expect(mockFocusDomNode).toHaveBeenCalledTimes(1))
    const focusedText = nodeText(mockFocusDomNode.mock.calls[0][0])
    expect(focusedText).toContain(INSTALL_TEXT)
    expect(focusedText).not.toContain(CLOSE_TEXT)
  })

  test('keeps focus without a ring on touch web while modality is disarmed', async () => {
    const { findByText } = await renderModal()
    await findByText(TITLE)
    await waitFor(() => expect(mockFocusDomNode).toHaveBeenCalledTimes(1))

    await fireEvent(screen.getByRole('button', { name: INSTALL_TEXT }), 'focus')

    expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
  })

  test('draws the ring after a keyboard Tab arms the modality', async () => {
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { findByText } = await renderModal()
    await findByText(TITLE)
    await waitFor(() => expect(mockFocusDomNode).toHaveBeenCalledTimes(1))

    await fireEvent(screen.getByRole('button', { name: INSTALL_TEXT }), 'focus')

    expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
  })

  test('draws the ring on TV where keyboard modality is always on', async () => {
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      const { findByText } = await renderModal()
      await findByText(TITLE)
      await waitFor(() => expect(mockFocusDomNode).toHaveBeenCalledTimes(1))

      await fireEvent(screen.getByRole('button', { name: INSTALL_TEXT }), 'focus')

      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      isTvSpy.mockRestore()
    }
  })
})
