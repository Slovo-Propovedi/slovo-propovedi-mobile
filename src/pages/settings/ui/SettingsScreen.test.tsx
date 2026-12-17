import { fireEvent } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { SettingsScreen } from './SettingsScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

// Секция бэкапа тянет экспорт/импорт (нативный expo-audio) — изолируем экран.
jest.mock('features/settings-backup', () => ({
  BackupSection: () => null,
}))

const THEME_SETTINGS_TITLE = 'Тема оформления'
const SERVER_URL_TITLE = 'URL сервера API'
const ADMIN_ENTRY_TITLE = 'Войти в аккаунт администратора'
const SCREEN_SAVER_TITLE = 'Заставка экрана'

describe('<SettingsScreen>', () => {
  test('renders the theme settings item', async () => {
    const ctx = getSharedTestCtx()

    const { getByText } = await renderWithProviders(<SettingsScreen />, { ctx })

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByText(THEME_SETTINGS_TITLE)).toBeTruthy()
  })

  test('renders the server URL settings section', async () => {
    const ctx = getSharedTestCtx()

    const { getByText } = await renderWithProviders(<SettingsScreen />, { ctx })

    expect(getByText(SERVER_URL_TITLE)).toBeTruthy()
  })

  test('theme settings item opens the theme dialog', async () => {
    const ctx = getSharedTestCtx()

    const { getByText } = await renderWithProviders(<SettingsScreen />, { ctx })

    await fireEvent.press(getByText(THEME_SETTINGS_TITLE))
    expect(getByText('Светлая')).toBeTruthy()
    expect(getByText('Тёмная')).toBeTruthy()
    expect(getByText('Как в системе')).toBeTruthy()
  })

  test('does not render the admin entry on the screen body', async () => {
    const ctx = getSharedTestCtx()

    const { queryByText } = await renderWithProviders(<SettingsScreen />, { ctx })

    expect(queryByText(ADMIN_ENTRY_TITLE)).toBeNull()
  })

  test('shows the screen saver row on Android TV', async () => {
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)

    try {
      const ctx = getSharedTestCtx()
      const { getByText } = await renderWithProviders(<SettingsScreen />, { ctx })

      expect(getByText(SCREEN_SAVER_TITLE)).toBeTruthy()
    } finally {
      isTvSpy.mockRestore()
    }
  })

  test('hides the screen saver row off TV', async () => {
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)

    try {
      const ctx = getSharedTestCtx()
      const { queryByText } = await renderWithProviders(<SettingsScreen />, { ctx })

      expect(queryByText(SCREEN_SAVER_TITLE)).toBeNull()
    } finally {
      isTvSpy.mockRestore()
    }
  })
})
