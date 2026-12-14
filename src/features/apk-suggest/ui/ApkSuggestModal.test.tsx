import AsyncStorage from '@react-native-async-storage/async-storage'
import { fireEvent, waitFor } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { APK_SUGGEST_DISMISSED_KEY, webUpdateModalVisibleAtom } from 'shared/model'
import { runApkInstall } from '../lib/latestApk'
import { navigateTo } from '../lib/navigate'
import { ApkSuggestModal } from './ApkSuggestModal'

jest.mock('../lib/latestApk', () => ({
  runApkInstall: jest.fn(),
}))

jest.mock('../lib/navigate', () => ({
  navigateTo: jest.fn(),
}))

const mockedRunApkInstall = runApkInstall as jest.MockedFunction<typeof runApkInstall>

const TITLE = 'Установить приложение?'
const REMEMBER_TEXT = 'Больше не показывать'
const INSTALL_TEXT = 'Установить'
const CLOSE_TEXT = 'Закрыть'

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

const setupWeb = async (userAgent: string) => {
  jest.clearAllMocks()
  await AsyncStorage.clear()
  jest.replaceProperty(Platform, 'OS', 'web')
  webUpdateModalVisibleAtom(getSharedTestCtx(), false)
  setUserAgent(userAgent)
}

const teardown = () => {
  jest.restoreAllMocks()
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
  beforeEach(async () => setupWeb(ANDROID_PHONE_UA))
  afterEach(teardown)

  test('starts the phone install flow and closes the modal', async () => {
    const { findByText, getByText, queryByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByText(INSTALL_TEXT))

    expect(mockedRunApkInstall).toHaveBeenCalledWith({ navigate: navigateTo, target: 'phone' })
    await waitFor(() => expect(queryByText(TITLE)).toBeNull())
  })

  test('starts the TV install flow for an Android TV visitor', async () => {
    setUserAgent(ANDROID_TV_UA)

    const { findByText, getByText } = await renderModal()
    await findByText(TITLE)

    await fireEvent.press(getByText(INSTALL_TEXT))

    expect(mockedRunApkInstall).toHaveBeenCalledWith({ navigate: navigateTo, target: 'tv' })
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
