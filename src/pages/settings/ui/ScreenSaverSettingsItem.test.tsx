import { createCtx } from '@reatom/framework'
import { userEvent } from '@testing-library/react-native'
import { Linking, Platform } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { ScreenSaverSettingsItem } from './ScreenSaverSettingsItem'

const DREAM_SETTINGS_ACTION = 'android.settings.DREAM_SETTINGS'
const TITLE = 'Заставка экрана'
const ROW_BUTTON_NAME = /Заставка экрана/

const renderItem = async () =>
  renderWithProviders(<ScreenSaverSettingsItem />, { ctx: createCtx() })

describe('<ScreenSaverSettingsItem>', () => {
  let isTvSpy: jest.SpyInstance
  let sendIntentSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    sendIntentSpy = jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    sendIntentSpy.mockRestore()
  })

  test('renders the screen saver row on TV', async () => {
    const { getByText } = await renderItem()

    expect(getByText(TITLE)).toBeTruthy()
  })

  test('tapping the row opens the system screen saver settings intent', async () => {
    const user = userEvent.setup()
    const { getByRole } = await renderItem()

    await user.press(getByRole('button', { name: ROW_BUTTON_NAME }))

    expect(sendIntentSpy).toHaveBeenCalledWith(DREAM_SETTINGS_ACTION)
  })

  test('is hidden on phones', async () => {
    isTvSpy.mockReturnValue(false)
    const { queryByText } = await renderItem()

    expect(queryByText(TITLE)).toBeNull()
  })

  test('is hidden on web where Platform.isTV is false', async () => {
    isTvSpy.mockReturnValue(false)
    const { queryByText } = await renderItem()

    expect(queryByText(TITLE)).toBeNull()
  })

  test('does not fire the intent on render', async () => {
    await renderItem()

    expect(sendIntentSpy).not.toHaveBeenCalled()
  })
})
