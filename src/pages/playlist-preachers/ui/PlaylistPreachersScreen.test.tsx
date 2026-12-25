import { createCtx } from '@reatom/framework'
import { fireEvent } from '@testing-library/react-native'
import { myPlaylistsLoadedAtom, type PlaylistData } from 'entities/playlist'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { type SermonData } from 'entities/sermon'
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

const mockPush = jest.fn()
const mockParams: { playlist?: string } = {}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/listen/playlist-preachers',
  useRouter: () => ({ push: mockPush }),
}))

const PLAYLIST_ID = 'pl-1'
const FIRST_PREACHER = 'Вовк Андрей Александрович'
const SECOND_PREACHER = 'Иванов Иван Иванович'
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
  title: 'Плейлист с проповедями',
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

describe('<PlaylistPreachersScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockParams.playlist = PLAYLIST_ID
  })

  test('renders each unique preacher full name in playlist order', async () => {
    const { getAllByText, getByText } = await renderScreen(PLAYLIST)

    expect(getByText(FIRST_PREACHER)).toBeTruthy()
    expect(getByText(SECOND_PREACHER)).toBeTruthy()
    expect(getAllByText(FIRST_PREACHER)).toHaveLength(1)
  })

  test('opens the preacher playlist route with the tapped preacher name', async () => {
    const { getByText } = await renderScreen(PLAYLIST)

    await fireEvent.press(getByText(SECOND_PREACHER))

    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: SECOND_PREACHER },
      pathname: '/listen/preacher-playlist',
    })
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

  test('shows the empty state when the playlist param is missing', async () => {
    mockParams.playlist = undefined

    const { getByText } = await renderScreen()

    expect(getByText(EMPTY_MESSAGE)).toBeTruthy()
  })
})
