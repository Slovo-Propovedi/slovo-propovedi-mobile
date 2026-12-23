import { act, fireEvent } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { webUpdateModalVisibleAtom } from 'shared/model'
import { useWebUpdateWatcher } from '../lib/useWebUpdateWatcher'
import { WebUpdateModal } from './WebUpdateModal'

jest.mock('../lib/useWebUpdateWatcher', () => ({
  useWebUpdateWatcher: jest.fn(),
}))

const mockedUseWebUpdateWatcher = useWebUpdateWatcher as jest.MockedFunction<
  typeof useWebUpdateWatcher
>

const buildHookReturn = (overrides?: Partial<ReturnType<typeof useWebUpdateWatcher>>) => ({
  apply: jest.fn(),
  applying: false,
  dismiss: jest.fn(),
  status: 'idle' as const,
  ...overrides,
})

describe('<WebUpdateModal>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.replaceProperty(Platform, 'OS', 'web')
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn())
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders nothing when idle', async () => {
    const { queryByText } = await renderWithProviders(<WebUpdateModal />)

    expect(queryByText('Доступна новая версия')).toBeNull()
  })

  test('shows the downloading message and disables the update button while installing', async () => {
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ status: 'installing' }))

    const { getByRole, getByText } = await renderWithProviders(<WebUpdateModal />)

    expect(getByText('Доступна новая версия')).toBeTruthy()
    expect(getByText(/скачивается в фоне/)).toBeTruthy()
    expect(getByRole('button', { disabled: true, name: 'Обновить' })).toBeTruthy()
    expect(getByRole('button', { name: 'Позже' })).toBeTruthy()
  })

  test('enables the update button when ready and applies on press', async () => {
    const apply = jest.fn()
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ apply, status: 'ready' }))

    const { getByRole } = await renderWithProviders(<WebUpdateModal />)

    fireEvent.press(getByRole('button', { name: 'Обновить' }))

    expect(apply).toHaveBeenCalledTimes(1)
  })

  test('calls dismiss when the later button is pressed', async () => {
    const dismiss = jest.fn()
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ dismiss, status: 'ready' }))

    const { getByRole } = await renderWithProviders(<WebUpdateModal />)

    fireEvent.press(getByRole('button', { name: 'Позже' }))

    expect(dismiss).toHaveBeenCalledTimes(1)
  })

  test('renders a close X that calls dismiss', async () => {
    const dismiss = jest.fn()
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ dismiss, status: 'ready' }))

    const { getByLabelText } = await renderWithProviders(<WebUpdateModal />)

    fireEvent.press(getByLabelText('Закрыть'))

    expect(dismiss).toHaveBeenCalledTimes(1)
  })

  test('disables the close X while applying', async () => {
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ applying: true, status: 'ready' }))

    const { getByRole } = await renderWithProviders(<WebUpdateModal />)

    expect(getByRole('button', { disabled: true, name: 'Закрыть' })).toBeTruthy()
  })

  test('disables both buttons while applying', async () => {
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ applying: true, status: 'ready' }))

    const { getByRole } = await renderWithProviders(<WebUpdateModal />)

    expect(getByRole('button', { disabled: true, name: 'Обновить' })).toBeTruthy()
    expect(getByRole('button', { disabled: true, name: 'Позже' })).toBeTruthy()
  })

  test('publishes its visibility for other web dialogs', async () => {
    mockedUseWebUpdateWatcher.mockReturnValue(buildHookReturn({ status: 'ready' }))

    const { ctx, unmount } = await renderWithProviders(<WebUpdateModal />)
    await act(async () => {})

    expect(ctx.get(webUpdateModalVisibleAtom)).toBe(true)

    await unmount()

    expect(ctx.get(webUpdateModalVisibleAtom)).toBe(false)
  })
})
