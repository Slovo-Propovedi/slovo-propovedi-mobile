import { createCtx } from '@reatom/framework'
import { fireEvent } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { myPlaylistsLoadedAtom, type PlaylistData, playlistHandoffAtom } from 'entities/playlist'
import { preacherHandoffAtom } from 'entities/preacher'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { type SermonData } from 'entities/sermon'
import { preachersMocks } from 'shared/api/generated'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPreachersScreen } from './PlaylistPreachersScreen'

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

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useLayoutBaseWidth: () => 390,
    useScreenChromePadding: () => ({ bottomChromeHeight: 0, topChromeHeight: 0 }),
  }
})

jest.mock('shared/ui/collapsing-navbar-driver', () => ({
  useCollapsingNavbarDriver: jest.fn(() => ({ headerBgOpacity: 0 })),
}))

jest.mock('widgets/playlist-list/lib/useCollapsingHeader', () => ({
  TITLE_TOP_GAP: 80,
  useCollapsingHeader: () => ({
    darkenStart: { value: 0 },
    headerHeight: 100,
    onTitleLayout: jest.fn(),
    scrollHandler: jest.fn(),
    scrollY: { value: 0 },
    titleAppearThreshold: { value: Number.MAX_SAFE_INTEGER },
  }),
}))

const mockPush = jest.fn()
const mockParams: { playlist?: string } = {}

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/listen/playlist-preachers',
  useRouter: () => ({ push: mockPush }),
}))

// A slow network never settles, so the loading state stays on screen.
jest.mock('../../playlist/lib/resolvePlaylistFromApi', () => ({
  resolvePlaylistFromApi: () => new Promise(() => {}),
}))

const PLAYLIST_ID = 'pl-1'
const LOADING_PLAYLIST_ID = 'pl-loading'
const FIRST_PREACHER = 'Вовк Андрей Александрович'
const SECOND_PREACHER = 'Иванов Иван Иванович'
const AVATAR_URI = 'https://example.com/avatar.png'
const TITLE = 'Проповедники'
const PLAYLIST_TITLE = 'Плейлист с проповедями'
const FULL_TITLE = `${TITLE} в плейлисте ${PLAYLIST_TITLE}`
const EMPTY_MESSAGE = 'В этом плейлисте нет проповедников'

const makeSermon = (artist: string, id: string): SermonData => ({
  artist,
  artwork: null,
  id,
  title: `Проповедь ${id}`,
})

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: 'Описание плейлиста',
  id: PLAYLIST_ID,
  sermons: [
    makeSermon(FIRST_PREACHER, 'sermon-1'),
    makeSermon(SECOND_PREACHER, 'sermon-2'),
    makeSermon(FIRST_PREACHER, 'sermon-3'),
  ],
  title: PLAYLIST_TITLE,
}

const makeSection = (playlist: PlaylistData): SectionData => ({
  id: 'section-1',
  itemsSize: 'small',
  playlists: [playlist],
  title: 'Раздел',
  transform: 'short',
})

const renderScreen = async (playlist?: PlaylistData) => {
  const ctx = createCtx()
  myPlaylistsLoadedAtom(ctx, true)
  if (playlist) dynamicSectionsAtom(ctx, [makeSection(playlist)])

  return renderWithProviders(<PlaylistPreachersScreen />, { ctx })
}

const countArtworkByUri = (
  container: Awaited<ReturnType<typeof renderScreen>>['container'],
  uri: string,
): number => container.queryAll(node => node.props?.source?.uri === uri).length

const findBrandPlaceholders = (
  container: Awaited<ReturnType<typeof renderScreen>>['container'],
): number => countArtworkByUri(container, APP_ICON_URI)

const getArtworkTileStyle = (image: Awaited<ReturnType<typeof renderScreen>>['container']) => {
  let node = image.parent
  while (node) {
    const style = StyleSheet.flatten(node.props.style)
    if (style?.width != null && style?.height != null) return style
    node = node.parent
  }

  throw new Error('artwork tile not found')
}

const getArtworkStyle = (
  container: Awaited<ReturnType<typeof renderScreen>>['container'],
  uri: string,
) => {
  const image = container.queryAll(node => node.props?.source?.uri === uri)[0]
  if (!image) throw new Error('artwork image not found')

  return getArtworkTileStyle(image)
}

describe('<PlaylistPreachersScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockParams.playlist = PLAYLIST_ID
  })

  test('renders the title with the playlist name and each unique preacher full name', async () => {
    const { getAllByText, getByText } = await renderScreen(PLAYLIST)

    expect(getByText(FULL_TITLE)).toBeTruthy()
    expect(getByText(FIRST_PREACHER)).toBeTruthy()
    expect(getByText(SECOND_PREACHER)).toBeTruthy()
    expect(getAllByText(FIRST_PREACHER)).toHaveLength(1)
  })

  test('renders brand placeholder artwork for every preacher row', async () => {
    const { container } = await renderScreen(PLAYLIST)

    expect(findBrandPlaceholders(container)).toBe(2)
    expect(
      container.queryAll(node => node.props?.testID === 'playlist-letter-avatar-background'),
    ).toHaveLength(0)
  })

  test('renders round branded placeholders with decorative preacher initials', async () => {
    const { container, getByText } = await renderScreen(PLAYLIST)

    expect(getByText('АА')).toBeTruthy()
    expect(getByText('ИИ')).toBeTruthy()
    expect(getByText('АА').props.accessible).toBe(false)

    const placeholders = container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)
    expect(placeholders).toHaveLength(2)
    for (const placeholder of placeholders) {
      const style = getArtworkTileStyle(placeholder)
      expect(style.width).toEqual(style.height)
      expect(style.borderRadius).toBe(Number(style.width) / 2)
    }
  })

  test('renders the server preacher avatar round without initials and keeps the brand placeholder for a null avatar', async () => {
    const withAvatar = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: AVATAR_URI,
      name: FIRST_PREACHER,
    })
    const withoutAvatar = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: SECOND_PREACHER,
    })
    const serverPlaylist: PlaylistData = { ...PLAYLIST, preachers: [withAvatar, withoutAvatar] }

    const { container, getByText, queryByText } = await renderScreen(serverPlaylist)

    expect(getByText(FIRST_PREACHER)).toBeTruthy()
    expect(container.queryAll(node => node.props?.source?.uri === AVATAR_URI)).toHaveLength(1)
    expect(findBrandPlaceholders(container)).toBe(1)
    expect(queryByText('АА')).toBeNull()
    expect(getByText('ИИ')).toBeTruthy()

    const avatarStyle = getArtworkStyle(container, AVATAR_URI)
    expect(avatarStyle.width).toEqual(avatarStyle.height)
    expect(avatarStyle.borderRadius).toBe(Number(avatarStyle.width) / 2)
  })

  test('renders the list below the screen header like the playlist list page', async () => {
    const { container, getByText } = await renderScreen(PLAYLIST)

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    const list = container.queryAll(
      node => node.props?.contentContainerStyle != null && node.props?.data != null,
    )[0]
    expect(list).toBeTruthy()
  })

  test('opens the preacher playlist route with the tapped preacher name', async () => {
    const { getByText } = await renderScreen(PLAYLIST)

    await fireEvent.press(getByText(SECOND_PREACHER))

    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: SECOND_PREACHER },
      pathname: '/listen/preacher-playlist',
    })
  })

  test('opens the preacher playlist route with the server preacher id and identity handoff', async () => {
    const preacher = preachersMocks.getPreacherControllerFindOneResponseMock({ avatar: null })
    const serverPlaylist: PlaylistData = { ...PLAYLIST, preachers: [preacher] }

    const { ctx, getByText } = await renderScreen(serverPlaylist)

    await fireEvent.press(getByText(preacher.name))

    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: preacher.id },
      pathname: '/listen/preacher-playlist',
    })
    expect(ctx.get(preacherHandoffAtom)[preacher.id]).toEqual({
      avatar: preacher.avatar,
      id: preacher.id,
      name: preacher.name,
    })
  })

  test('shows playlist-list style skeleton rows while the playlist is loading', async () => {
    mockParams.playlist = LOADING_PLAYLIST_ID

    const { container, queryByText } = await renderScreen()

    expect(
      container.queryAll(node => node.props?.testID === 'playlist-list-item-skeleton'),
    ).toHaveLength(6)
    expect(
      container.queryAll(node => node.props?.testID === 'playlist-list-item-skeleton-artwork'),
    ).toHaveLength(6)
    expect(
      container.queryAll(node => node.props?.testID === 'playlist-list-item-skeleton-title'),
    ).toHaveLength(6)
    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(0)
    expect(queryByText(EMPTY_MESSAGE)).toBeNull()
  })

  test('renders instantly from the playlist navigation handoff', async () => {
    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, true)
    playlistHandoffAtom(ctx, { [PLAYLIST_ID]: PLAYLIST })

    const { getByText, queryAllByText } = await renderWithProviders(<PlaylistPreachersScreen />, {
      ctx,
    })

    expect(getByText(FULL_TITLE)).toBeTruthy()
    expect(getByText(FIRST_PREACHER)).toBeTruthy()
    expect(queryAllByText(EMPTY_MESSAGE)).toHaveLength(0)
  })

  test('shows the empty state when all preachers are blank', async () => {
    const playlist = {
      ...PLAYLIST,
      sermons: [makeSermon('   ', 'sermon-1'), makeSermon('', 'sermon-2')],
    }
    const { getByText, queryByText } = await renderScreen(playlist)

    expect(queryByText(FIRST_PREACHER)).toBeNull()
    expect(getByText(EMPTY_MESSAGE)).toBeTruthy()
  })

  test('falls back to the plain title while the playlist is unresolved', async () => {
    mockParams.playlist = undefined

    const { getByText, queryByText } = await renderScreen()

    expect(getByText(TITLE)).toBeTruthy()
    expect(queryByText(/в плейлисте/)).toBeNull()
    expect(getByText(EMPTY_MESSAGE)).toBeTruthy()
  })
})
