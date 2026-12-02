import { fireEvent } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme } from 'shared/ui/theme'
import { PlaylistHeroControls } from './PlaylistHeroControls'

const mockAddAllToOffline = jest.fn()
const mockStopCaching = jest.fn()
const mockOfflineMenu = {
  allCached: false,
  handleAddAllToOfflineConfirm: mockAddAllToOffline,
  handleStopCaching: mockStopCaching,
  isAddAllToOfflineDisabled: false,
  isCaching: false,
  isOfflineItemsVisible: true,
}

jest.mock('../lib/usePlaylistOfflineMenu', () => ({
  usePlaylistOfflineMenu: () => mockOfflineMenu,
}))

jest.mock('features/onboarding', () => {
  const { Fragment } = jest.requireActual('react')
  return {
    OnboardingTarget: ({ children }: { children: React.ReactNode }) => (
      <Fragment>{children}</Fragment>
    ),
  }
})

jest.mock('expo-blur', () => {
  const { View } = jest.requireActual('react-native')
  return { BlurTargetView: View, BlurView: View }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const PALETTE = {
  colors: {
    isDark: true,
    separator: 'rgba(255, 255, 255, 0.2)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.75)',
  },
  dominant: '#123456',
}

const renderControls = async (overrides: { isPlayAllDisabled?: boolean } = {}) => {
  const onPressPlayAll = jest.fn()
  const onScrollToList = jest.fn()

  const utils = await renderWithProviders(
    <PlaylistHeroControls
      tracksData={[]}
      palette={PALETTE}
      theme={DarkTheme}
      playlistTitle='Плейлист'
      onPressPlayAll={onPressPlayAll}
      onScrollToList={onScrollToList}
      isPlayAllDisabled={overrides.isPlayAllDisabled ?? false}
    />,
  )

  return { ...utils, onPressPlayAll, onScrollToList }
}

describe('<PlaylistHeroControls>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockOfflineMenu.allCached = false
    mockOfflineMenu.isAddAllToOfflineDisabled = false
    mockOfflineMenu.isCaching = false
    mockOfflineMenu.isOfflineItemsVisible = true
  })

  test('idle offline button starts caching every sermon', async () => {
    const { getByLabelText } = await renderControls()

    await fireEvent.press(getByLabelText('Добавить все в офлайн'))

    expect(mockAddAllToOffline).toHaveBeenCalledTimes(1)
  })

  test('caching offline button shows a spinner and stops the run', async () => {
    mockOfflineMenu.isCaching = true
    const { container, getByLabelText } = await renderControls()

    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(1)

    await fireEvent.press(getByLabelText('Остановить добавление в офлайн'))

    expect(mockStopCaching).toHaveBeenCalledTimes(1)
  })

  test('fully cached offline button is disabled and keeps removal in the menu', async () => {
    mockOfflineMenu.allCached = true
    const { getByLabelText } = await renderControls()

    const button = getByLabelText('Все проповеди в офлайне')

    expect(button).toBeDisabled()

    await fireEvent.press(button)

    expect(mockAddAllToOffline).not.toHaveBeenCalled()
    expect(mockStopCaching).not.toHaveBeenCalled()
  })

  test('offline button respects the add-all guards', async () => {
    mockOfflineMenu.isAddAllToOfflineDisabled = true
    const { getByLabelText } = await renderControls()

    const button = getByLabelText('Добавить все в офлайн')

    expect(button).toBeDisabled()
  })

  test('play pill invokes the screen play-all handler', async () => {
    const { getByLabelText, onPressPlayAll } = await renderControls()

    await fireEvent.press(getByLabelText('Слушать плейлист'))

    expect(onPressPlayAll).toHaveBeenCalledTimes(1)
  })

  test('disabled play pill is dimmed', async () => {
    const { getByLabelText } = await renderControls({ isPlayAllDisabled: true })

    const pill = getByLabelText('Слушать плейлист')

    expect(pill).toBeDisabled()
    expect(pill).toHaveStyle({ opacity: 0.4 })
  })

  test('scroll-down button reveals the sermon list', async () => {
    const { getByLabelText, onScrollToList } = await renderControls()

    await fireEvent.press(getByLabelText('Показать список проповедей'))

    expect(onScrollToList).toHaveBeenCalledTimes(1)
  })
})
