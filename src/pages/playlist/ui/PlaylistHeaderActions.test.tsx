import { createRef, type ReactNode } from 'react'
import { type ViewInstance } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { PLAYLIST_DOTS_ICON_SIZE } from 'entities/track-list'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistHeaderActions } from './PlaylistHeaderActions'
import { PlaylistShareButton } from './PlaylistShareButton'

const mockIonicons = jest.fn()
const mockMaterialCommunityIcons = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    Ionicons: (props: { name: string }) => {
      mockIonicons(props)

      return <Text>{props.name}</Text>
    },
    MaterialCommunityIcons: (props: { name: string }) => {
      mockMaterialCommunityIcons(props)

      return <Text>{props.name}</Text>
    },
  }
})

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children }: { children: ReactNode }) => <>{children}</>,
  useTourActionRegistrar: jest.fn(),
}))

jest.mock('shared/routing', () => ({
  useNavigationGuard: () => (action: () => void) => action(),
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('../lib/usePlaylistShare', () => ({
  usePlaylistShare: () => ({
    canShare: true,
    closeShareModal: jest.fn(),
    copyShareLink: jest.fn(),
    isShareModalVisible: false,
    openShareModal: jest.fn(),
    sendShareLink: jest.fn(),
    shareUrl: null,
  }),
}))

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: '',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

describe('<PlaylistHeaderActions>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('grows every action glyph one step inside the unchanged button boxes', async () => {
    await renderWithProviders(
      <PlaylistHeaderActions
        isEditable
        onOpenMenu={jest.fn()}
        playlistId={PLAYLIST.id}
        accessibilityLabel='Меню плейлиста'
        buttonRef={createRef<ViewInstance>()}
        beforeMenu={<PlaylistShareButton playlist={PLAYLIST} />}
      />,
    )

    expect(mockIonicons).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'create-outline', size: 34 }),
    )
    expect(mockIonicons).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'share-outline', size: 34 }),
    )
    expect(mockMaterialCommunityIcons).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'dots-horizontal', size: PLAYLIST_DOTS_ICON_SIZE }),
    )
  })

  test('threads the sheet menu focus target to the menu trigger', async () => {
    const { getByLabelText } = await renderWithProviders(
      <PlaylistHeaderActions
        isEditable={false}
        onOpenMenu={jest.fn()}
        playlistId={PLAYLIST.id}
        accessibilityLabel='Меню плейлиста'
        buttonRef={createRef<ViewInstance>()}
        menuDpadFocus={{ nextFocusDown: 77, nextFocusUp: 66 }}
      />,
    )

    const button = getByLabelText('Меню плейлиста')
    expect(button.props.nextFocusDown).toBe(77)
    expect(button.props.nextFocusUp).toBe(66)
  })
})
