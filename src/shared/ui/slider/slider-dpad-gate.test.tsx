import { screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { getSharedTestCtx, renderWithProviders } from '../../mocks/renderWithProviders'
import { SliderDpadGateContext } from './slider-dpad-gate-context'
import { SliderTitle } from './slider-title'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const renderTitle = (isEntered: boolean) =>
  renderWithProviders(
    <SliderDpadGateContext.Provider value={{ isEntered, registerEntryNode: jest.fn() }}>
      <SliderTitle fontSize={24} title='Секция' />
    </SliderDpadGateContext.Provider>,
    { ctx: getSharedTestCtx() },
  )

describe('SliderTitle under the listen D-pad gate', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let isTVSpy: jest.SpyInstance

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isTVSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
  })

  afterEach(() => {
    isTVSpy.mockRestore()
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('is unfocusable and claims no initial focus while the container is closed', async () => {
    await renderTitle(false)
    const title = screen.getByRole('button', { name: 'Секция' })

    expect(title.props.focusable).toBe(false)
    expect(title.props.hasTVPreferredFocus).toBe(false)
  })

  test('becomes focusable again once the container is entered', async () => {
    await renderTitle(true)
    const title = screen.getByRole('button', { name: 'Секция' })

    expect(title.props.focusable).toBe(true)
  })
})
