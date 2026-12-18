import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Platform, StyleSheet } from 'react-native'
import {
  FAVORITES_PLAYLIST,
  type LocalPlaylistData,
  myPlaylistsAtom,
  myPlaylistsLoadedAtom,
} from 'entities/playlist'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { renderWithProviders } from 'shared/mocks'
import { type SermonShape } from 'shared/model'
import { PlaylistEditScreen } from './PlaylistEditScreen'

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

// MarqueeText renders the title twice (visible + measurer), so a single-Text
// stub keeps text queries unambiguous in list-row tests.
jest.mock('shared/ui/marquee-text/marquee-text', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    MarqueeText: ({ testID, text }: { testID?: string; text: string }) => (
      <Text testID={testID}>{text}</Text>
    ),
  }
})

const mockBack = jest.fn()
const mockPush = jest.fn()
const mockRename = jest.fn()
const mockReorder = jest.fn()
const mockDrag = jest.fn()
const mockSetOptions = jest.fn()

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ playlist: 'local-1' }),
  useNavigation: () => ({ setOptions: mockSetOptions }),
  usePathname: () => '/playlist-edit',
  useRouter: () => ({ back: mockBack, push: mockPush }),
}))

// The screen hydrates the atom on mount; a real storage read would clobber the
// seeded atom. Rename/reorder are replaced with spies while the real reorder and
// delete actions stay available through the actual module.
jest.mock('entities/playlist', () => {
  const actual = jest.requireActual('entities/playlist')
  const { action } = jest.requireActual('@reatom/framework')

  return {
    ...actual,
    loadMyPlaylists: action(() => Promise.resolve([]), 'loadMyPlaylistsMock'),
    renameLocalPlaylist: action((_ctx: unknown, playlistId: unknown, title: unknown) => {
      mockRename(playlistId, title)
      return Promise.resolve()
    }, 'renameLocalPlaylistMock'),
    reorderLocalPlaylistSermons: action(
      (_ctx: unknown, playlistId: unknown, sermonIds: unknown) => {
        mockReorder(playlistId, sermonIds)
        return Promise.resolve()
      },
      'reorderLocalPlaylistSermonsMock',
    ),
  }
})

// DraggableFlatList is a pure-JS reanimated list; a FlatList passthrough renders
// the rows while injecting the real drag handle callback and capturing the real
// `onDragEnd`, so handle-only dragging and reorder can be exercised.
let mockCapturedOnDragEnd: ((info: { data: SermonShape[] }) => void) | null = null

jest.mock('react-native-draggable-flatlist', () => {
  const { FlatList } = jest.requireActual('react-native')

  return {
    __esModule: true,
    default: ({
      onDragEnd,
      renderItem,
      ...props
    }: {
      onDragEnd: (info: { data: SermonShape[] }) => void
      renderItem: (params: {
        drag: () => void
        index: number
        isActive: boolean
        item: SermonShape
      }) => null | ReactElement
    }) => {
      mockCapturedOnDragEnd = onDragEnd
      return (
        <FlatList
          {...props}
          renderItem={({ index, item }: { index: number; item: SermonShape }) =>
            renderItem({ drag: mockDrag, index, isActive: false, item })
          }
        />
      )
    },
  }
})

const NAME_LABEL = 'Название'
const SAVE_LABEL = 'Сохранить'
const HEADER_SAVE_LABEL = 'Сохранить изменения'
const DELETE_LABEL = 'Удалить плейлист'
const DRAG_LABEL = 'Переместить проповедь'
const DELETE_DIALOG_TITLE = 'Удалить плейлист?'
const DELETE_CONFIRM_TEXT = 'Удалить'
const EMPTY_MESSAGE = 'В плейлисте пока нет проповедей'
const TWO_SERMONS_TITLE = 'Проповеди (2)'

const SERMON_A: SermonShape = {
  artist: 'Автор A',
  artwork: null,
  book: 'От Матфея',
  chapter: 5,
  id: 's1',
  title: 'Проповедь A',
  verse: [3, 5],
}
const SERMON_B: SermonShape = { artist: 'Автор B', artwork: null, id: 's2', title: 'Проповедь B' }

const PLAYLIST: LocalPlaylistData = {
  id: 'local-1',
  sermonIds: ['s1', 's2'],
  sermons: [SERMON_A, SERMON_B],
  title: 'Мой плейлист',
}

// Imported-from-a-link playlist: authoritative ids, no snapshots. The edit screen
// must resolve them against the locally loaded catalog (bug: it used to render an
// empty list for these).
const ID_ONLY_PLAYLIST: LocalPlaylistData = {
  id: 'local-1',
  sermonIds: ['s1', 's2'],
  sermons: [],
  title: 'Импортированный',
}

const CATALOG_SECTIONS: SectionData[] = [
  {
    id: 'section-1',
    itemsSize: 'small',
    playlists: [{ artwork: null, id: 'pl-1', sermons: [SERMON_A, SERMON_B], title: 'Каталог' }],
    title: 'Раздел',
    transform: 'short',
  },
]

const renderScreen = async ({
  playlist = PLAYLIST,
  sections = [],
}: { playlist?: LocalPlaylistData; sections?: SectionData[] } = {}) => {
  const ctx = createCtx()
  myPlaylistsAtom(ctx, [FAVORITES_PLAYLIST, playlist])
  myPlaylistsLoadedAtom(ctx, true)
  dynamicSectionsAtom(ctx, sections)

  return renderWithProviders(<PlaylistEditScreen />, { ctx })
}

type HeaderRight = () => ReactElement

// The header save action is installed through `navigation.setOptions`; render the
// captured `headerRight` so its enabled state and onPress can be exercised.
const getHeaderRight = (): HeaderRight | undefined => {
  const calls = mockSetOptions.mock.calls
  for (let index = calls.length - 1; index >= 0; index -= 1) {
    const [options] = calls[index] as [{ headerRight?: HeaderRight }]
    if (options?.headerRight) return options.headerRight
  }
  return undefined
}

const renderHeader = async (ctx: ReturnType<typeof createCtx>) => {
  const headerRight = getHeaderRight()
  if (!headerRight) throw new Error('headerRight was never set')

  return renderWithProviders(<>{headerRight()}</>, { ctx })
}

describe('<PlaylistEditScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCapturedOnDragEnd = null
  })

  test('renders the title field and the sermon list with drag handles', async () => {
    const { getAllByLabelText, getByLabelText, getByText } = await renderScreen()

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByLabelText(NAME_LABEL).props.value).toBe('Мой плейлист')
    expect(getByText(TWO_SERMONS_TITLE)).toBeTruthy()
    expect(getByText(SERMON_A.title)).toBeTruthy()
    expect(getByText(SERMON_B.title)).toBeTruthy()
    expect(getByText('Автор A · От Матфея 5:3-5')).toBeTruthy()
    expect(getByText('Автор B')).toBeTruthy()
    expect(getAllByLabelText(DRAG_LABEL)).toHaveLength(2)
  })

  test('keeps the drag list scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { container } = await renderScreen()
      const list = container.queryAll(
        node => node.props?.containerStyle != null && Array.isArray(node.props?.data),
      )[0]

      expect(list?.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(list?.props.style)).toMatchObject({ outlineStyle: 'none' })
    } finally {
      restorePlatform.restore()
    }
  })

  test('starts the drag from the handle and ignores a long-press on the row body', async () => {
    const { getAllByLabelText, getByText } = await renderScreen()

    await fireEvent(getAllByLabelText(DRAG_LABEL)[0], 'pressIn')
    expect(mockDrag).toHaveBeenCalledTimes(1)

    await fireEvent(getByText(SERMON_A.title), 'longPress')
    expect(mockDrag).toHaveBeenCalledTimes(1)
  })

  test('renames the playlist on save and goes back', async () => {
    const { getByLabelText, getByText } = await renderScreen()

    await act(async () => {
      fireEvent.changeText(getByLabelText(NAME_LABEL), '  Новое  ')
    })
    await fireEvent.press(getByText(SAVE_LABEL))

    await waitFor(() => expect(mockRename).toHaveBeenCalledWith('local-1', 'Новое'))
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  test('reorders the sermons on save and goes back', async () => {
    const { getByText } = await renderScreen()

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })
    await fireEvent.press(getByText(SAVE_LABEL))

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  test('resolves an id-only playlist against the loaded catalog', async () => {
    const { getByText } = await renderScreen({
      playlist: ID_ONLY_PLAYLIST,
      sections: CATALOG_SECTIONS,
    })

    expect(getByText(TWO_SERMONS_TITLE)).toBeTruthy()
    expect(getByText(SERMON_A.title)).toBeTruthy()
    expect(getByText(SERMON_B.title)).toBeTruthy()
  })

  test('keeps an id-only playlist empty when no catalog sermon resolves', async () => {
    const { getByText } = await renderScreen({ playlist: ID_ONLY_PLAYLIST })

    expect(getByText('Проповеди (0)')).toBeTruthy()
    expect(getByText(EMPTY_MESSAGE)).toBeTruthy()
  })

  test('saves the resolved order of an id-only playlist as sermonIds', async () => {
    const { getByText } = await renderScreen({
      playlist: ID_ONLY_PLAYLIST,
      sections: CATALOG_SECTIONS,
    })

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })
    await fireEvent.press(getByText(SAVE_LABEL))

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  test('stays unchanged when the id-only list hydrates after mount', async () => {
    const { ctx, getAllByLabelText, getByRole, getByText } = await renderScreen({
      playlist: ID_ONLY_PLAYLIST,
    })

    expect(getByText('Проповеди (0)')).toBeTruthy()

    await act(async () => {
      dynamicSectionsAtom(ctx, CATALOG_SECTIONS)
    })

    expect(getByText(TWO_SERMONS_TITLE)).toBeTruthy()
    expect(getByText(SERMON_A.title)).toBeTruthy()
    expect(getAllByLabelText(DRAG_LABEL)).toHaveLength(2)

    const saveButton = getByRole('button', { name: SAVE_LABEL })
    expect(saveButton).toBeDisabled()

    await fireEvent.press(saveButton)

    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('saves the reorder after the id-only list hydrates late', async () => {
    const { ctx, getByRole, getByText } = await renderScreen({ playlist: ID_ONLY_PLAYLIST })

    await act(async () => {
      dynamicSectionsAtom(ctx, CATALOG_SECTIONS)
    })
    expect(getByText(TWO_SERMONS_TITLE)).toBeTruthy()

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })

    const saveButton = getByRole('button', { name: SAVE_LABEL })
    expect(saveButton).toBeEnabled()

    await fireEvent.press(saveButton)

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  test('does not save while nothing changed', async () => {
    const { getByText } = await renderScreen()

    await fireEvent.press(getByText(SAVE_LABEL))

    expect(mockRename).not.toHaveBeenCalled()
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('shows a header save button that does nothing while unchanged', async () => {
    const screen = await renderScreen()
    const header = await renderHeader(screen.ctx)

    await fireEvent.press(header.getByLabelText(HEADER_SAVE_LABEL))

    expect(mockRename).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('saves the rename from the header save button', async () => {
    const screen = await renderScreen()

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(NAME_LABEL), 'Новое')
    })
    const header = await renderHeader(screen.ctx)

    await fireEvent.press(header.getByLabelText(HEADER_SAVE_LABEL))

    await waitFor(() => expect(mockRename).toHaveBeenCalledWith('local-1', 'Новое'))
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).toHaveBeenCalledTimes(1)
  })

  test('deletes the playlist after confirmation and goes back', async () => {
    const { getByLabelText, getByText } = await renderScreen()

    await fireEvent.press(getByLabelText(DELETE_LABEL))
    await waitFor(() => expect(getByText(DELETE_DIALOG_TITLE)).toBeTruthy())

    await fireEvent.press(getByText(DELETE_CONFIRM_TEXT))

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1))
  })

  test('shows the not-found state for an unknown playlist', async () => {
    const ctx = createCtx()
    myPlaylistsAtom(ctx, [FAVORITES_PLAYLIST])
    myPlaylistsLoadedAtom(ctx, true)

    const { getByText } = await renderWithProviders(<PlaylistEditScreen />, { ctx })

    expect(getByText('Плейлист не найден')).toBeTruthy()
  })
})
