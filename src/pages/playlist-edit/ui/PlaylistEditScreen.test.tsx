import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { type ReactElement, useSyncExternalStore } from 'react'
import { BackHandler, DeviceEventEmitter, Platform, StyleSheet } from 'react-native'
import {
  FAVORITES_PLAYLIST,
  type LocalPlaylistData,
  myPlaylistsAtom,
  myPlaylistsLoadedAtom,
} from 'entities/playlist'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import {
  isKeyboardFocusAtom,
  keyboardInputSourceAtom,
} from 'shared/lib/focus-visibility/isKeyboardFocus'
import { findListFocusContainer, findRowedElement, pressListFocusKey } from 'shared/lib/testing'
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
const mockNavigate = jest.fn()
const mockPush = jest.fn()
const mockRename = jest.fn()
const mockReorder = jest.fn()
const mockDrag = jest.fn()

type HeaderRight = () => ReactElement

let mockHeaderRight: HeaderRight | undefined
const headerListeners = new Set<() => void>()
const mockSetOptions = jest.fn((options?: { headerRight?: HeaderRight }) => {
  if (options === undefined || !('headerRight' in options)) return
  mockHeaderRight = options.headerRight
  headerListeners.forEach(listener => listener())
})
const subscribeHeader = (listener: () => void) => {
  headerListeners.add(listener)

  return () => {
    headerListeners.delete(listener)
  }
}
const getHeaderSnapshot = () => mockHeaderRight
const HeaderHost = () => {
  const headerRight = useSyncExternalStore(subscribeHeader, getHeaderSnapshot, getHeaderSnapshot)

  return headerRight === undefined ? null : <>{headerRight()}</>
}

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ playlist: 'local-1' }),
  useNavigation: () => ({ setOptions: mockSetOptions }),
  usePathname: () => '/playlist-edit',
  useRouter: () => ({
    back: mockBack,
    canGoBack: () => true,
    navigate: mockNavigate,
    push: mockPush,
  }),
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
const HEADER_SAVE_LABEL = 'Сохранить изменения'
const DELETE_LABEL = 'Удалить плейлист'
const DRAG_LABEL = 'Переместить проповедь'
const DELETE_ROW_LABEL = 'Удалить проповедь из плейлиста'
const DELETE_ROW_DIALOG_TITLE = 'Удалить проповедь из плейлиста?'
const DELETE_DIALOG_TITLE = 'Удалить плейлист?'
const DELETE_CONFIRM_TEXT = 'Удалить'
const CANCEL_TEXT = 'Отмена'
type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1]
const BACK_PRESS_EVENT = { timeStamp: 0, type: 'hardwareBackPress' }
const DRAG_MODE_HINT = 'перетаскивают проповедь'
const EXIT_DRAG_HINT = 'выйти из режима'
const IDLE_DRAG_HINT = 'режим перетаскивания'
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

const SAVED_PLAYLIST_ROUTE = {
  params: { playlist: PLAYLIST.id },
  pathname: '/listen/playlist',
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

  return renderWithProviders(
    <>
      <PlaylistEditScreen />
      <HeaderHost />
    </>,
    { ctx },
  )
}

const armWebKeyboard = async (ctx: ReturnType<typeof createCtx>) => {
  await act(async () => {
    isKeyboardFocusAtom(ctx, true)
  })
}

const focusRow = async (title: string) => {
  await act(async () => {
    findRowedElement(title).props.onFocus()
  })
}

describe('<PlaylistEditScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCapturedOnDragEnd = null
    mockHeaderRight = undefined
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the title field and the sermon list with delete and drag handles', async () => {
    const { getAllByLabelText, getByLabelText, getByText } = await renderScreen()

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(getByLabelText(NAME_LABEL).props.value).toBe('Мой плейлист')
    expect(getByText(TWO_SERMONS_TITLE)).toBeTruthy()
    expect(getByText(SERMON_A.title)).toBeTruthy()
    expect(getByText(SERMON_B.title)).toBeTruthy()
    expect(getByText('Автор A · От Матфея 5:3-5')).toBeTruthy()
    expect(getByText('Автор B')).toBeTruthy()
    expect(getAllByLabelText(DRAG_LABEL)).toHaveLength(2)
    expect(getAllByLabelText(DELETE_ROW_LABEL)).toHaveLength(2)
  })

  test('puts each row delete button left of its drag handle', async () => {
    const { getAllByLabelText } = await renderScreen()

    const labels = getAllByLabelText(/Удалить проповедь из плейлиста|Переместить проповедь/).map(
      node => node.props.accessibilityLabel,
    )

    expect(labels).toEqual([DELETE_ROW_LABEL, DRAG_LABEL, DELETE_ROW_LABEL, DRAG_LABEL])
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

  test('renames the playlist on save and navigates to the playlist page', async () => {
    const screen = await renderScreen()

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(NAME_LABEL), '  Новое  ')
    })
    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    await waitFor(() => expect(mockRename).toHaveBeenCalledWith('local-1', 'Новое'))
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith(SAVED_PLAYLIST_ROUTE)
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('reorders the sermons on save and navigates to the playlist page', async () => {
    const screen = await renderScreen()

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })
    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith(SAVED_PLAYLIST_ROUTE)
    expect(mockBack).not.toHaveBeenCalled()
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
    const screen = await renderScreen({
      playlist: ID_ONLY_PLAYLIST,
      sections: CATALOG_SECTIONS,
    })

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })
    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith(SAVED_PLAYLIST_ROUTE)
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('stays unchanged when the id-only list hydrates after mount', async () => {
    const screen = await renderScreen({ playlist: ID_ONLY_PLAYLIST })

    expect(screen.getByText('Проповеди (0)')).toBeTruthy()

    await act(async () => {
      dynamicSectionsAtom(screen.ctx, CATALOG_SECTIONS)
    })

    expect(screen.getByText(TWO_SERMONS_TITLE)).toBeTruthy()
    expect(screen.getByText(SERMON_A.title)).toBeTruthy()
    expect(screen.getAllByLabelText(DRAG_LABEL)).toHaveLength(2)

    const saveButton = screen.getByRole('button', { name: HEADER_SAVE_LABEL })
    expect(saveButton).toBeDisabled()

    await fireEvent.press(saveButton)

    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  test('saves the reorder after the id-only list hydrates late', async () => {
    const screen = await renderScreen({ playlist: ID_ONLY_PLAYLIST })

    await act(async () => {
      dynamicSectionsAtom(screen.ctx, CATALOG_SECTIONS)
    })
    expect(screen.getByText(TWO_SERMONS_TITLE)).toBeTruthy()

    await act(async () => {
      mockCapturedOnDragEnd?.({ data: [SERMON_B, SERMON_A] })
    })

    const saveButton = screen.getByRole('button', { name: HEADER_SAVE_LABEL })
    expect(saveButton).toBeEnabled()

    await fireEvent.press(saveButton)

    await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    expect(mockRename).not.toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith(SAVED_PLAYLIST_ROUTE)
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('does not save while nothing changed', async () => {
    const screen = await renderScreen()

    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    expect(mockRename).not.toHaveBeenCalled()
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  test('removes the bottom save and playlist delete actions and shows the header trash', async () => {
    const screen = await renderScreen()

    expect(screen.queryByText('Сохранить')).toBeNull()
    expect(screen.getAllByLabelText(DELETE_LABEL)).toHaveLength(1)
    expect(screen.getByLabelText(HEADER_SAVE_LABEL)).toBeTruthy()
    expect(screen.getByLabelText(DELETE_LABEL)).toBeTruthy()
  })

  test('saves the rename from the header save button', async () => {
    const screen = await renderScreen()

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(NAME_LABEL), 'Новое')
    })

    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    await waitFor(() => expect(mockRename).toHaveBeenCalledWith('local-1', 'Новое'))
    expect(mockReorder).not.toHaveBeenCalled()
    expect(mockNavigate).toHaveBeenCalledWith(SAVED_PLAYLIST_ROUTE)
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('deletes the playlist from the header trash after confirmation and goes back', async () => {
    const screen = await renderScreen()

    await fireEvent.press(screen.getByLabelText(DELETE_LABEL))
    await waitFor(() => expect(screen.getByText(DELETE_DIALOG_TITLE)).toBeTruthy())

    const confirmButton = screen.getByRole('button', { name: DELETE_CONFIRM_TEXT })
    await fireEvent.press(confirmButton)

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1))
  })

  test('removes a sermon from the row delete button after confirmation', async () => {
    const screen = await renderScreen()

    await fireEvent.press(screen.getAllByLabelText(DELETE_ROW_LABEL)[0])

    await waitFor(() =>
      expect(
        screen.getByText(DELETE_ROW_DIALOG_TITLE, { includeHiddenElements: true }),
      ).toBeTruthy(),
    )

    await act(async () => {
      fireEvent.press(screen.getByText(DELETE_CONFIRM_TEXT, { includeHiddenElements: true }))
    })

    await waitFor(() => expect(screen.queryByText(SERMON_A.title)).toBeNull())
    expect(screen.getByText(SERMON_B.title)).toBeTruthy()
    expect(
      screen.ctx.get(myPlaylistsAtom).find(playlist => playlist.id === 'local-1')?.sermonIds,
    ).toEqual(['s2'])
  })

  test('cancels a row removal without removing the sermon', async () => {
    const screen = await renderScreen()

    await fireEvent.press(screen.getAllByLabelText(DELETE_ROW_LABEL)[0])
    await waitFor(() =>
      expect(
        screen.getByText(DELETE_ROW_DIALOG_TITLE, { includeHiddenElements: true }),
      ).toBeTruthy(),
    )

    await act(async () => {
      fireEvent.press(screen.getByText(CANCEL_TEXT, { includeHiddenElements: true }))
    })

    expect(screen.getByText(SERMON_A.title)).toBeTruthy()
    expect(
      screen.ctx.get(myPlaylistsAtom).find(playlist => playlist.id === 'local-1')?.sermonIds,
    ).toEqual(['s1', 's2'])
  })

  test('roves row, delete and drag handle stops and wraps at the list ends on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderScreen()
      await armWebKeyboard(screen.ctx)
      await focusRow(SERMON_A.title)

      const dragHandles = screen.getAllByLabelText(DRAG_LABEL)
      const deleteButtons = screen.getAllByLabelText(DELETE_ROW_LABEL)
      expect(findRowedElement(SERMON_A.title).props.tabIndex).toBe(0)
      expect(deleteButtons[0]?.props.tabIndex).toBe(-1)
      expect(dragHandles[0]?.props.tabIndex).toBe(-1)

      await pressListFocusKey('ArrowDown')
      expect(deleteButtons[0]?.props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowDown')
      expect(dragHandles[0]?.props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowDown')
      expect(findRowedElement(SERMON_B.title).props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowUp')
      expect(dragHandles[0]?.props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowUp')
      expect(deleteButtons[0]?.props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowUp')
      expect(findRowedElement(SERMON_A.title).props.tabIndex).toBe(0)
      await pressListFocusKey('ArrowUp')
      expect(dragHandles[1]?.props.tabIndex).toBe(0)
      expect(findListFocusContainer()).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('shows the idle Enter drag hint on a focused handle and the drag-mode hint while dragging', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderScreen()
      await armWebKeyboard(screen.ctx)
      await focusRow(SERMON_A.title)
      await pressListFocusKey('ArrowDown')
      await pressListFocusKey('ArrowDown')

      expect(screen.getByText(IDLE_DRAG_HINT)).toBeTruthy()
      expect(screen.queryByText(DRAG_MODE_HINT)).toBeNull()

      await pressListFocusKey('Enter')
      expect(screen.getByText(DRAG_MODE_HINT)).toBeTruthy()
      expect(screen.getByText(EXIT_DRAG_HINT)).toBeTruthy()
      expect(screen.getByText('Esc')).toBeTruthy()
      expect(screen.queryByText(IDLE_DRAG_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('moves the sermon with arrows in keyboard drag mode and exits with Enter', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderScreen()
      await armWebKeyboard(screen.ctx)
      await focusRow(SERMON_A.title)
      await pressListFocusKey('ArrowDown')
      await pressListFocusKey('ArrowDown')
      await pressListFocusKey('Enter')

      await pressListFocusKey('ArrowDown')
      expect(screen.getByText(DRAG_MODE_HINT)).toBeTruthy()
      await pressListFocusKey('Enter')
      expect(screen.queryByText(DRAG_MODE_HINT)).toBeNull()

      await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))
      await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    } finally {
      restorePlatform.restore()
    }
  })

  test('starts keyboard drag mode from the handle button when the keyboard modality is armed', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderScreen()
      await armWebKeyboard(screen.ctx)

      await fireEvent.press(screen.getAllByLabelText(DRAG_LABEL)[0])

      expect(screen.getByText(DRAG_MODE_HINT)).toBeTruthy()
      await pressListFocusKey('ArrowDown')
      await pressListFocusKey('Escape')
      expect(screen.queryByText(DRAG_MODE_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('exits keyboard drag mode with Back before the list layer on Android D-pad', async () => {
    const restoreOS = jest.replaceProperty(Platform, 'OS', 'android')
    const isTv = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const listeners: BackPressHandler[] = []
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      listeners.push(handler)
      return { remove: jest.fn() }
    })
    try {
      const screen = await renderScreen()
      const handle = screen.getAllByLabelText(DRAG_LABEL)[0]
      await fireEvent.press(handle)
      expect(screen.getByText(DRAG_MODE_HINT)).toBeTruthy()
      expect(screen.getByText('Назад')).toBeTruthy()

      const topListener = listeners[listeners.length - 1]
      await act(async () => {
        expect(topListener?.(BACK_PRESS_EVENT)).toBe(true)
      })
      expect(screen.queryByText(DRAG_MODE_HINT)).toBeNull()

      await act(async () => {
        keyboardInputSourceAtom(screen.ctx, 'keyboard')
      })
      await fireEvent.press(handle)
      expect(screen.getByText('Esc')).toBeTruthy()

      await act(async () => {
        keyboardInputSourceAtom(screen.ctx, 'dpad')
      })
      expect(screen.getByText('Назад')).toBeTruthy()
      expect(screen.queryByText('Esc')).toBeNull()
    } finally {
      isTv.mockRestore()
      restoreOS.restore()
    }
  })

  test('ignores a pointer-style press on the handle while keyboard modality is disarmed', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const screen = await renderScreen()

      await fireEvent.press(screen.getAllByLabelText(DRAG_LABEL)[0])

      expect(screen.queryByText(DRAG_MODE_HINT)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('reorders a dragged sermon from D-pad remote events on Android TV', async () => {
    const restoreOS = jest.replaceProperty(Platform, 'OS', 'android')
    const isTv = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      const screen = await renderScreen()
      await fireEvent.press(screen.getAllByLabelText(DRAG_LABEL)[0])

      await act(async () => {
        DeviceEventEmitter.emit('onHWKeyEvent', { eventKeyAction: 1, eventType: 'down' })
      })

      await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))
      await waitFor(() => expect(mockReorder).toHaveBeenCalledWith('local-1', ['s2', 's1']))
    } finally {
      isTv.mockRestore()
      restoreOS.restore()
    }
  })

  test('shows a header save button that does nothing while unchanged', async () => {
    const screen = await renderScreen()

    await fireEvent.press(screen.getByLabelText(HEADER_SAVE_LABEL))

    expect(mockRename).not.toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  test('shows the not-found state for an unknown playlist', async () => {
    const ctx = createCtx()
    myPlaylistsAtom(ctx, [FAVORITES_PLAYLIST])
    myPlaylistsLoadedAtom(ctx, true)

    const { getByText } = await renderWithProviders(<PlaylistEditScreen />, { ctx })

    expect(getByText('Плейлист не найден')).toBeTruthy()
  })
})
