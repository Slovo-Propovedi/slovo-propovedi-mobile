import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { playlistsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  createKeyDownEvent,
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { AdminPlaylistDetailScreen } from './AdminPlaylistDetailScreen'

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

const mockFindOne = jest.fn()
const mockRemove = jest.fn()
const mockReorder = jest.fn()
const mockBack = jest.fn()
const mockPush = jest.fn()
const mockSermonUpdate = jest.fn()
const mockShowToast = jest.fn()

jest.mock('shared/api', () => ({
  playlistsApi: {
    getPlaylists: () => ({
      playlistControllerFindOne: mockFindOne,
      playlistControllerRemove: mockRemove,
      reorderSermonsInPlaylist: mockReorder,
    }),
  },
  sermonsApi: {
    getSermons: () => ({ sermonControllerUpdate: mockSermonUpdate }),
  },
}))

jest.mock('shared/model', () => ({
  ...jest.requireActual('shared/model'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}))

// The real dropdown gates presses behind an onLayout measurement; a Pressable
// stub keeps the item pressable under test.
jest.mock('shared/ui/menu', () => {
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    ...jest.requireActual('shared/ui/menu'),
    MenuDropdown: ({
      items,
      visible,
    }: {
      items: Array<{ onPress: () => void; text: string }>
      visible: boolean
    }) =>
      visible ? (
        <>
          {items.map(item => (
            <Pressable key={item.text} onPress={item.onPress}>
              <Text>{item.text}</Text>
            </Pressable>
          ))}
        </>
      ) : null,
    useMenuTriggerFade: () => ({}),
  }
})

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    Stack: {
      // Delete now lives in the header (headerRight). Render it so the test can press it.
      Screen: ({ options }: { options?: { headerRight?: () => unknown } }) =>
        options?.headerRight
          ? React.createElement(React.Fragment, null, options.headerRight())
          : null,
    },
    useFocusEffect: (callback: () => () => void | void) => {
      const { useEffect } = jest.requireActual('react') as {
        useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
      }
      useEffect(callback, [callback])
    },
    useIsFocused: () => true,
    useLocalSearchParams: () => ({ id: 'p1' }),
    useRouter: () => ({ back: mockBack, push: mockPush }),
  }
})

// DraggableFlatList is a pure-JS reanimated list; a FlatList passthrough keeps
// the row rendering under test while still handing rows their drag handle.
jest.mock('react-native-draggable-flatlist', () => {
  const { FlatList } = jest.requireActual('react-native')

  return {
    __esModule: true,
    default: ({
      renderItem,
      ...props
    }: {
      renderItem: (params: {
        drag: () => void
        getIndex: () => number
        index: number
        item: unknown
      }) => React.ReactNode
    }) => (
      <FlatList
        {...props}
        renderItem={({ index, item }: { index: number; item: unknown }) =>
          renderItem({ drag: jest.fn(), getIndex: () => index, index, item })
        }
      />
    ),
  }
})

const createPlaylist = () => {
  const playlist = playlistsMocks.getPlaylistControllerFindOneResponseMock({
    description: 'Описание',
    title: 'Плейлист',
  })
  playlist.sermons = [playlist.sermons[0]]
  playlist.sections = [playlist.sections[0]]

  return playlist
}

const PLAYLIST_ARTWORK = 'https://cdn.example.com/playlist.jpg'
const MENU_BUTTON_LABEL = 'Меню проповедей плейлиста'
const MENU_ITEM_TEXT = 'Установить обложки из плейлиста'
const DIALOG_TITLE = 'Установить обложки из плейлиста?'
const CONFIRM_TEXT = 'ОК'
const NO_ARTWORK_MESSAGE = 'У плейлиста нет обложки'
const UPDATED_MESSAGE = 'Обложки обновлены'

describe('<AdminPlaylistDetailScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockRemove.mockResolvedValue({ status: 'ok' })
    mockSermonUpdate.mockResolvedValue({ status: 'ok' })
    mockMeasureInWindow({ height: 44, width: 44, x: 0, y: 0 })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the playlist hero and its sermons', async () => {
    const playlist = createPlaylist()
    mockFindOne.mockResolvedValue(playlist)

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText('Плейлист')).toBeTruthy()
    expect(await findByText('Описание')).toBeTruthy()
    expect(await findByText('Проповеди плейлиста (1)')).toBeTruthy()
  })

  test('opens the admin sermon detail when a sermon row is pressed', async () => {
    const playlist = createPlaylist()
    const sermon = playlist.sermons[0]
    mockFindOne.mockResolvedValue(playlist)

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)
    fireEvent.press(await findByText(sermon.title))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: sermon.id },
      pathname: '/admin/sermons/[id]',
    })
  })

  test('renders the sections the playlist belongs to', async () => {
    const playlist = createPlaylist()
    mockFindOne.mockResolvedValue(playlist)

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    expect(await findByText('Разделы (1)')).toBeTruthy()
    expect(await findByText(playlist.sections[0].title)).toBeTruthy()
  })

  test('opens the admin section detail when a section row is pressed', async () => {
    const playlist = createPlaylist()
    const section = playlist.sections[0]
    mockFindOne.mockResolvedValue(playlist)

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)
    fireEvent.press(await findByText(section.title))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: section.id },
      pathname: '/admin/sections/[id]',
    })
  })

  test('omits the sections block when the playlist belongs to no sections', async () => {
    const playlist = createPlaylist()
    playlist.sections = []
    mockFindOne.mockResolvedValue(playlist)

    const { findByText, queryByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    expect(await findByText('Проповеди плейлиста (1)')).toBeTruthy()
    expect(queryByText('Разделы (0)')).toBeNull()
  })

  test('shows the not-found state when the playlist is missing', async () => {
    mockFindOne.mockRejectedValue(new Error('404'))

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    expect(await findByText('Плейлист не найден')).toBeTruthy()
  })

  test('deletes the playlist and navigates back after confirmation', async () => {
    mockFindOne.mockResolvedValue(createPlaylist())

    const { findByLabelText, findByText, getAllByText } = await renderWithProviders(
      <AdminPlaylistDetailScreen />,
    )
    // Async queries are awaited OUTSIDE act: RNTL's `findBy*` disables
    // IS_REACT_ACT_ENVIRONMENT for its whole run, so awaiting it inside an act
    // scope leaves React's act queue open while the flag is off.
    const deleteAction = await findByLabelText('Удалить')
    await act(async () => {
      await fireEvent.press(deleteAction)
    })

    // The dialog mounts inside RN Modal; its confirm button shares the «Удалить»
    // label with the header action.
    expect(await findByText('Удалить плейлист?')).toBeTruthy()
    const confirmButtons = getAllByText('Удалить', { includeHiddenElements: true })
    await act(async () => {
      await fireEvent.press(confirmButtons[confirmButtons.length - 1])
    })

    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('p1'))
    await waitFor(() => expect(mockBack).toHaveBeenCalled())
  })

  test('sets every sermon artwork from the playlist artwork', async () => {
    const playlist = createPlaylist()
    const firstSermon = playlist.sermons[0]
    const secondSermon = { ...firstSermon, id: 'sermon-2' }
    playlist.artwork = PLAYLIST_ARTWORK
    playlist.sermons = [firstSermon, secondSermon]
    mockFindOne.mockResolvedValue(playlist)

    const { findByLabelText, findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    const menuButton = await findByLabelText(MENU_BUTTON_LABEL)
    await act(async () => {
      fireEvent.press(menuButton)
    })
    const menuItem = await findByText(MENU_ITEM_TEXT)
    await act(async () => {
      fireEvent.press(menuItem)
    })

    expect(await findByText(DIALOG_TITLE, { includeHiddenElements: true })).toBeTruthy()
    const confirmButton = await findByText(CONFIRM_TEXT, { includeHiddenElements: true })
    await act(async () => {
      fireEvent.press(confirmButton)
    })

    await waitFor(() => expect(mockSermonUpdate).toHaveBeenCalledTimes(2))
    expect(mockSermonUpdate).toHaveBeenNthCalledWith(
      1,
      firstSermon.id,
      expect.objectContaining({
        artwork: PLAYLIST_ARTWORK,
        playlistsIds: firstSermon.playlists.map(item => item.id),
      }),
    )
    expect(mockSermonUpdate).toHaveBeenNthCalledWith(
      2,
      secondSermon.id,
      expect.objectContaining({ artwork: PLAYLIST_ARTWORK }),
    )
    expect(mockShowToast).toHaveBeenCalledWith(expect.anything(), UPDATED_MESSAGE)
  })

  test('shows a toast and skips updates when the playlist has no artwork', async () => {
    const playlist = createPlaylist()
    playlist.artwork = ''
    mockFindOne.mockResolvedValue(playlist)

    const { findByLabelText, findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />)

    const menuButton = await findByLabelText(MENU_BUTTON_LABEL)
    await act(async () => {
      fireEvent.press(menuButton)
    })
    const menuItem = await findByText(MENU_ITEM_TEXT)
    await act(async () => {
      fireEvent.press(menuItem)
    })
    const confirmButton = await findByText(CONFIRM_TEXT, { includeHiddenElements: true })
    await act(async () => {
      fireEvent.press(confirmButton)
    })

    await waitFor(() =>
      expect(mockShowToast).toHaveBeenCalledWith(expect.anything(), NO_ARTWORK_MESSAGE),
    )
    expect(mockSermonUpdate).not.toHaveBeenCalled()
  })
})

describe('<AdminPlaylistDetailScreen> web roving sermons list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves section rows separately from the sermons list', async () => {
    const playlist = createPlaylist()
    const sourceSection = playlist.sections[0]
    if (!sourceSection) throw new Error('playlist mock must carry a section')
    playlist.sections = [
      { ...sourceSection, id: 'sec1', title: 'Раздел 1' },
      { ...sourceSection, id: 'sec2', title: 'Раздел 2' },
    ]
    mockFindOne.mockResolvedValue(playlist)
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)

    const { findByText } = await renderWithProviders(<AdminPlaylistDetailScreen />, { ctx })
    await findByText('Раздел 1')
    await findByText('Раздел 2')
    const firstSection = findRowedElement('Раздел 1')
    let sectionContainer = firstSection.parent
    while (sectionContainer !== null && typeof sectionContainer.props.onKeyDown !== 'function')
      sectionContainer = sectionContainer.parent
    if (!sectionContainer) throw new Error('section list container was not rendered')
    const pressSectionKey = async (key: string) => {
      const event = createKeyDownEvent(key)
      await act(async () => {
        sectionContainer?.props.onKeyDown(event)
      })

      return event
    }

    expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)
    expect(findRowedElement('Раздел 2').props.tabIndex).toBe(-1)

    await act(async () => {
      findRowedElement('Раздел 1').props.onFocus()
    })
    await pressSectionKey('ArrowDown')
    expect(findRowedElement('Раздел 2').props.tabIndex).toBe(0)
    await pressSectionKey('ArrowUp')
    expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)

    const env = installContainerTabDom(sectionContainer)
    try {
      const event = await pressSectionKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)
      expect(findRowedElement('Раздел 2').props.tabIndex).toBe(-1)
    } finally {
      env.restore()
    }
  })

  test('roves row and drag-handle stops, skips the list on Tab and follows the admin chain', async () => {
    const playlist = createPlaylist()
    const firstSermon = playlist.sermons[0]
    if (!firstSermon) throw new Error('playlist mock must carry a sermon')
    playlist.sermons = [
      { ...firstSermon, id: 's1', title: 'Проповедь 1' },
      { ...firstSermon, id: 's2', title: 'Проповедь 2' },
    ]
    mockFindOne.mockResolvedValue(playlist)
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const renderTree = (probeVersion: number) => (
      <>
        <AdminPlaylistDetailScreen />
        <FocusChainProbe
          slot='pageAction'
          key={`page-action-${probeVersion}`}
          node={pageActionNode as unknown as ViewInstance}
        />
        <FocusChainProbe
          slot='miniPill'
          key={`mini-pill-${probeVersion}`}
          node={miniPillNode as unknown as ViewInstance}
        />
      </>
    )
    const { findByText, rerender } = await renderWithProviders(renderTree(1), { ctx })
    await findByText('Проповедь 1')
    await findByText('Проповедь 2')
    await rerender(renderTree(2))
    const dragHandles = screen.getAllByLabelText('Переместить проповедь')
    const firstDrag = dragHandles[0]
    if (!firstDrag) throw new Error('drag handle was not rendered')
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Проповедь 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)
    expect(firstDrag.props.tabIndex).toBe(-1)
    expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(-1)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(-1)
    expect(firstDrag.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(dragHandles[1]?.props.tabIndex).toBe(0)
    expect(firstDrag.props.tabIndex).toBe(-1)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)
      expect(firstDrag.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Проповедь 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
