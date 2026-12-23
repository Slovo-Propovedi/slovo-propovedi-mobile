import { type Atom, createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { findNodeHandle, Platform, StyleSheet, View, type ViewInstance } from 'react-native'
import { type LocalPlaylistData, type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  createKeyDownEvent,
  findListFocusContainer,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { toastAtom } from 'shared/model'
import { type AddToPlaylistControls } from '../lib/addToPlaylistControls'
import { AddToPlaylistModal } from './AddToPlaylistModal'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const mockTogglePlaylistSermon = jest.fn()
const mockFocusDomNode = jest.fn()

jest.mock('shared/lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

jest.mock('shared/lib/tab-cycle/webTabCycle.dom', () => {
  const actual = jest.requireActual('shared/lib/tab-cycle/webTabCycle.dom')
  return {
    ...actual,
    focusDomNode: (node: unknown) => {
      mockFocusDomNode(node)
      return actual.focusDomNode(node)
    },
  }
})

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => {
  const ids = new WeakMap<object, number>()
  let nextId = 700
  return {
    ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
    findNodeHandle: (node: unknown) => {
      if (typeof node === 'number') return node
      if (typeof node !== 'object' || node === null) return null
      let id = ids.get(node)
      if (id === undefined) {
        id = nextId
        nextId += 1
        ids.set(node, id)
      }
      return id
    },
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [(event: { eventKeyAction?: number; eventType: string }) => void]>
  }
).default

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))
  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}
const mockedRequestNativeFocus = requestNativeFocus as jest.Mock

// Reatom v1001 atoms are callable at runtime (ctx, value) but the public Atom
// type exposes no call signature, hence the intersection for seeding in tests.
type SeedableAtom<T> = Atom<T> & ((ctx: unknown, value: T) => void)

// eslint-disable-next-line sonarjs/no-duplicate-string -- module id is unavoidable here
jest.mock('entities/playlist', () => {
  const actual = jest.requireActual('entities/playlist')
  return {
    ...actual,
    togglePlaylistSermon: (...args: unknown[]) => mockTogglePlaylistSermon(...args),
  }
})

const { FAVORITES_PLAYLIST, MAX_CUSTOM_PLAYLIST_SERMONS, myPlaylistsAtom, myPlaylistsLoadedAtom } =
  jest.requireActual('entities/playlist') as {
    FAVORITES_PLAYLIST: { id: string; sermonIds: string[]; sermons: unknown[]; title: string }
    MAX_CUSTOM_PLAYLIST_SERMONS: number
    myPlaylistsAtom: SeedableAtom<LocalPlaylistData[]>
    myPlaylistsLoadedAtom: SeedableAtom<boolean>
  }

const SERMON_ID = 'sermon-1'
const PLAIN_PLAYLIST_ID = 'pl-1'
const PLAIN_TITLE = 'Проповеди недели'
const LIMIT_CAPTION = `Достигнут лимит — ${MAX_CUSTOM_PLAYLIST_SERMONS} проповедей`
const SAVE_LABEL = 'Сохранить'
const CANCEL_LABEL = 'Отмена'
const NAME_LABEL = 'Название'
const CREATE_PLAYLIST_LABEL = 'Создать плейлист'
const RETURN_LABEL = 'Вернуться к списку плейлистов'
const MODAL_TITLE = 'Добавить в плейлист'
const CREATE_LABEL = 'Создать'
const NEW_PLAYLIST_TITLE = 'Проповеди на неделю'
const INPUT_HOST_MISSING = 'the input host was not rendered'

const SERMON: SermonData = {
  artist: 'Pastor',
  artwork: null,
  audioUrl: 'https://cdn/sermon-1.mp3',
  id: SERMON_ID,
  title: 'Слово',
}

// Ids deliberately avoid SERMON_ID so a "full" playlist can be seeded without
// accidentally containing the sermon under test.
const buildSermons = (count: number): SermonData[] =>
  Array.from({ length: count }, (_, index) => ({ ...SERMON, id: `full-${index}` }))

const seedPlaylists = (
  ctx: ReturnType<typeof createCtx>,
  favoritesSermons: SermonData[],
  plainSermons: SermonData[] = [],
) => {
  myPlaylistsAtom(ctx, [
    {
      ...FAVORITES_PLAYLIST,
      sermonIds: favoritesSermons.map(sermon => sermon.id),
      sermons: favoritesSermons,
    },
    {
      id: PLAIN_PLAYLIST_ID,
      sermonIds: plainSermons.map(sermon => sermon.id),
      sermons: plainSermons,
      title: PLAIN_TITLE,
    },
  ])
}

const mockOnClose = jest.fn()

const renderModal = async (ctx: ReturnType<typeof createCtx>) =>
  renderWithProviders(
    <AddToPlaylistModal visible onClose={mockOnClose} state={{ kind: 'sermon', sermon: SERMON }} />,
    { ctx },
  )

const SOURCE_A: SermonData = { ...SERMON, id: 'source-a', title: 'Первая' }
const SOURCE_B: SermonData = { ...SERMON, id: 'source-b', title: 'Вторая' }
const SOURCE_PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'source',
  sermons: [SOURCE_A, SOURCE_B],
  title: 'Источник',
}
const LIMIT_TOAST = `В плейлисте максимум ${MAX_CUSTOM_PLAYLIST_SERMONS} проповедей`

const renderAllModal = async (ctx: ReturnType<typeof createCtx>) =>
  renderWithProviders(
    <AddToPlaylistModal
      visible
      onClose={mockOnClose}
      state={{ kind: 'all', playlist: SOURCE_PLAYLIST }}
    />,
    { ctx },
  )

// Membership rows are the only buttons carrying an accessibility `checked` state
// (the footer buttons only carry `disabled`), so this isolates them from the footer.
const getRows = () =>
  screen
    .getAllByRole('button')
    .filter(button => button.props.accessibilityState?.checked !== undefined)

const getSaveButton = () => screen.getByRole('button', { name: SAVE_LABEL })

const pressRow = async (index: number) => {
  await act(async () => {
    fireEvent.press(getRows()[index])
  })
}

const pressSave = async () => {
  await act(async () => {
    fireEvent.press(getSaveButton())
  })
}

const pressCancel = async () => {
  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: CANCEL_LABEL }))
  })
}

const markPlaylistsLoaded = (ctx: ReturnType<typeof createCtx>) => {
  myPlaylistsLoadedAtom(ctx, true)
}

const getCreateButton = () => screen.getByRole('button', { name: CREATE_PLAYLIST_LABEL })

const pressCreatePlaylist = async () => {
  await act(async () => {
    fireEvent.press(getCreateButton())
  })
}

const changeTitle = async (text: string) => {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText(NAME_LABEL), text)
  })
}

const pressCreateSubmit = async () => {
  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: CREATE_LABEL }))
  })
}

const pressCreateCancel = async () => {
  await act(async () => {
    fireEvent.press(screen.getByRole('button', { name: CANCEL_LABEL }))
  })
}

const findRowByTitle = (title: string) =>
  getRows().find(row => within(row).queryByText(title) !== null)

const pressRowByTitle = async (title: string) => {
  const row = findRowByTitle(title)
  if (!row) throw new Error(`row "${title}" was not rendered`)
  await act(async () => {
    fireEvent.press(row)
  })
}

describe('<AddToPlaylistModal>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTogglePlaylistSermon.mockReset()
    mockOnClose.mockReset()
  })

  test('renders containing playlists first with checked boxes', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)

    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(2)
    expect(checkboxes[0]).toBeChecked()
    expect(checkboxes[1]).not.toBeChecked()
  })

  test('keeps not-contained playlists unchecked', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])

    await renderModal(ctx)

    for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).not.toBeChecked()
  })

  test('disables save until a draft change and enables it once toggled', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)

    expect(getSaveButton()).toBeDisabled()

    await pressRow(1)
    expect(getSaveButton()).toBeEnabled()

    // Reverting the checkbox back to its initial value makes the draft pristine.
    await pressRow(1)
    expect(getSaveButton()).toBeDisabled()
  })

  test('applies membership only after save, not on the checkbox press', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)
    await pressRow(1)

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()

    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon.mock.calls[0][0]).toBe(ctx)
    expect(mockTogglePlaylistSermon.mock.calls[0][1]).toBe(PLAIN_PLAYLIST_ID)
    expect(mockTogglePlaylistSermon.mock.calls[0][2]).toEqual(SERMON)
    expect(mockTogglePlaylistSermon.mock.calls[0][3]).toBe(true)
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  test('saves only the changed playlists', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)
    await pressRow(1)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
  })

  test('removes membership for a contained playlist on save', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)
    await pressRow(0)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon.mock.calls[0][1]).toBe(FAVORITES_PLAYLIST.id)
    expect(mockTogglePlaylistSermon.mock.calls[0][3]).toBe(false)
  })

  test('cancel discards the draft and closes without entity calls', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)
    await pressRow(1)
    await pressCancel()

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  test('renders a close X that closes the modal', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)
    await renderModal(ctx)

    await fireEvent.press(screen.getByLabelText('Закрыть'))

    expect(mockOnClose).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
  })

  test('backdrop press discards the draft without entity calls', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])

    await renderModal(ctx)
    await pressRow(1)
    await act(async () => {
      fireEvent.press(screen.getByTestId('modal-backdrop'))
    })

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  test('disables and captions a full playlist the sermon is not in', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [], buildSermons(MAX_CUSTOM_PLAYLIST_SERMONS))

    await renderModal(ctx)

    expect(screen.getByText(LIMIT_CAPTION)).toBeTruthy()
    expect(getRows()[1].props.accessibilityState.disabled).toBe(true)
    expect(getSaveButton()).toBeDisabled()
  })

  test('keeps a full playlist enabled when the sermon is already a member', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON, ...buildSermons(MAX_CUSTOM_PLAYLIST_SERMONS - 1)])

    await renderModal(ctx)

    expect(screen.queryByText(LIMIT_CAPTION)).toBeNull()

    await pressRow(0)
    expect(getSaveButton()).toBeEnabled()
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon.mock.calls[0][3]).toBe(false)
  })
})

describe('<AddToPlaylistModal> batch mode', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTogglePlaylistSermon.mockReset()
    mockOnClose.mockReset()
  })

  test('checks a target that already contains every source sermon', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SOURCE_A, SOURCE_B])

    await renderAllModal(ctx)

    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes[0]).toBeChecked()
    expect(checkboxes[1]).not.toBeChecked()
    expect(getSaveButton()).toBeDisabled()
  })

  test('disables save until a draft change and enables it once toggled', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])

    await renderAllModal(ctx)

    expect(getSaveButton()).toBeDisabled()

    await pressRow(1)
    expect(getSaveButton()).toBeEnabled()
  })

  test('toggling only drafts, no entity calls before save', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])

    await renderAllModal(ctx)
    await pressRow(1)

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
  })

  test('save adds only the missing source sermons as true', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SOURCE_A])

    await renderAllModal(ctx)
    await pressRow(0)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon.mock.calls[0][1]).toBe(FAVORITES_PLAYLIST.id)
    expect(mockTogglePlaylistSermon.mock.calls[0][2]).toEqual(SOURCE_B)
    expect(mockTogglePlaylistSermon.mock.calls[0][3]).toBe(true)
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  test('stops adding on limit-reached and shows the limit toast', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    mockTogglePlaylistSermon.mockResolvedValue('limit-reached')

    await renderAllModal(ctx)
    await pressRow(1)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(ctx.get(toastAtom)).toBe(LIMIT_TOAST)
  })

  test('unchecking a fully-contained target removes every source sermon', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SOURCE_A, SOURCE_B])

    await renderAllModal(ctx)
    await pressRow(0)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(2)
    expect(mockTogglePlaylistSermon.mock.calls[0][1]).toBe(FAVORITES_PLAYLIST.id)
    expect(mockTogglePlaylistSermon.mock.calls[0][2]).toEqual(SOURCE_A)
    expect(mockTogglePlaylistSermon.mock.calls[0][3]).toBe(false)
    expect(mockTogglePlaylistSermon.mock.calls[1][2]).toEqual(SOURCE_B)
    expect(mockTogglePlaylistSermon.mock.calls[1][3]).toBe(false)
  })
})

describe('<AddToPlaylistModal> create playlist', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTogglePlaylistSermon.mockReset()
    mockOnClose.mockReset()
  })

  test('renders the create-playlist button in sermon mode', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])

    await renderModal(ctx)

    expect(getCreateButton()).toBeTruthy()
  })

  test('renders the create-playlist button in batch mode', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])

    await renderAllModal(ctx)

    expect(getCreateButton()).toBeTruthy()
  })

  test('swaps the create icon for a back-to-list icon while the form is open', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    markPlaylistsLoaded(ctx)

    await renderModal(ctx)
    expect(screen.getByText(MODAL_TITLE)).toBeTruthy()

    await pressCreatePlaylist()

    expect(screen.getByText(MODAL_TITLE)).toBeTruthy()
    expect(screen.queryByRole('button', { name: CREATE_PLAYLIST_LABEL })).toBeNull()

    const returnButton = screen.getByRole('button', { name: RETURN_LABEL })
    await act(async () => {
      fireEvent.press(returnButton)
    })

    expect(screen.queryByRole('button', { name: RETURN_LABEL })).toBeNull()
    expect(getCreateButton()).toBeTruthy()
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0)
  })

  test('switches to the inline form and back, keeping submit disabled until a title', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    markPlaylistsLoaded(ctx)

    await renderModal(ctx)
    await pressCreatePlaylist()

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByLabelText(NAME_LABEL)).toBeTruthy()
    expect(screen.getByRole('button', { name: CREATE_LABEL })).toBeDisabled()

    await pressCreateCancel()

    expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0)
  })

  test('creates a playlist from the modal and saves the sermon into it', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    markPlaylistsLoaded(ctx)

    await renderModal(ctx)
    await pressCreatePlaylist()
    await changeTitle(NEW_PLAYLIST_TITLE)
    await pressCreateSubmit()

    await waitFor(() => expect(screen.queryByLabelText(NAME_LABEL)).toBeNull())
    expect(screen.getByText(NEW_PLAYLIST_TITLE)).toBeTruthy()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)

    const created = ctx.get(myPlaylistsAtom).find(playlist => playlist.title === NEW_PLAYLIST_TITLE)
    if (!created) throw new Error('created playlist is missing from the atom')

    await pressRowByTitle(NEW_PLAYLIST_TITLE)
    await pressSave()

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(mockTogglePlaylistSermon).toHaveBeenCalledWith(ctx, created.id, SERMON, true)
  })

  test('keeps the draft when the create form is opened and cancelled', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    markPlaylistsLoaded(ctx)

    await renderModal(ctx)
    await pressRow(1)
    expect(getSaveButton()).toBeEnabled()

    await pressCreatePlaylist()
    await pressCreateCancel()

    expect(screen.getAllByRole('checkbox')[1]).toBeChecked()
    expect(getSaveButton()).toBeEnabled()
  })
})

describe('<AddToPlaylistModal> onboarding bindings', () => {
  const ROW_WRAPPER_PREFIX = 'row-wrapper-'
  const SAVE_WRAPPER_ID = 'save-wrapper'

  beforeEach(() => {
    jest.clearAllMocks()
    mockTogglePlaylistSermon.mockReset()
    mockOnClose.mockReset()
  })

  const renderBoundModal = async (
    ctx: ReturnType<typeof createCtx>,
    bindings: {
      bindControls?: (controls: AddToPlaylistControls | null) => void
      renderRowWrapper?: (row: ReactElement, playlistId: string) => ReactElement
      renderSaveWrapper?: (save: ReactElement) => ReactElement
    },
  ) =>
    renderWithProviders(
      <AddToPlaylistModal
        visible
        onClose={mockOnClose}
        state={{ kind: 'sermon', sermon: SERMON }}
        {...bindings}
      />,
      { ctx },
    )

  test('wraps every playlist row and the save button in the provided wrappers', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    const renderRowWrapper = jest.fn((row: ReactElement, playlistId: string) => (
      <View testID={`${ROW_WRAPPER_PREFIX}${playlistId}`}>{row}</View>
    ))
    const renderSaveWrapper = jest.fn((save: ReactElement) => (
      <View testID={SAVE_WRAPPER_ID}>{save}</View>
    ))

    await renderBoundModal(ctx, { renderRowWrapper, renderSaveWrapper })

    expect(screen.getByTestId(`${ROW_WRAPPER_PREFIX}${FAVORITES_PLAYLIST.id}`)).toBeTruthy()
    expect(screen.getByTestId(`${ROW_WRAPPER_PREFIX}${PLAIN_PLAYLIST_ID}`)).toBeTruthy()
    expect(screen.getByTestId(SAVE_WRAPPER_ID)).toBeTruthy()
  })

  test('hands setPlaylistChecked to bindControls and ticks the favorites checkbox', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    const bindControls = jest.fn<void, [AddToPlaylistControls | null]>()

    await renderBoundModal(ctx, { bindControls })

    const controls = bindControls.mock.calls[0][0]
    if (!controls) throw new Error('controls were not bound on mount')
    expect(getSaveButton()).toBeDisabled()

    await act(async () => {
      controls.setPlaylistChecked(FAVORITES_PLAYLIST.id, true)
    })

    expect(screen.getAllByRole('checkbox')[0]).toBeChecked()
    expect(getSaveButton()).toBeEnabled()
  })

  test('clears the bound controls on unmount', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [])
    const bindControls = jest.fn<void, [AddToPlaylistControls | null]>()

    const { unmount } = await renderBoundModal(ctx, { bindControls })

    await unmount()

    expect(bindControls).toHaveBeenLastCalledWith(null)
  })
})

const seedFavoritesOnly = (
  ctx: ReturnType<typeof createCtx>,
  favoritesSermons: SermonData[] = [],
) => {
  myPlaylistsAtom(ctx, [
    {
      ...FAVORITES_PLAYLIST,
      sermonIds: favoritesSermons.map(sermon => sermon.id),
      sermons: favoritesSermons,
    },
  ])
}

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]

describe('<AddToPlaylistModal> TV checkbox rows', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTVEventHandler.mockClear()
    mockedRequestNativeFocus.mockClear()
  })

  test('toggles the only row on first open with favorites only and no inner focus stop', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await renderModal(ctx)

    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).toHaveProp('focusable', false)
    expect(getSaveButton()).toBeDisabled()

    await pressRow(0)
    expect(getSaveButton()).toBeEnabled()
  })

  test('keeps the newly created playlist row toggleable and its checkbox inert', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)
    markPlaylistsLoaded(ctx)

    await renderModal(ctx)
    await pressCreatePlaylist()
    await changeTitle(NEW_PLAYLIST_TITLE)
    await pressCreateSubmit()
    await waitFor(() => expect(screen.queryByLabelText(NAME_LABEL)).toBeNull())

    const created = findRowByTitle(NEW_PLAYLIST_TITLE)
    if (!created) throw new Error('the created playlist row was not rendered')
    const checkboxes = screen.getAllByRole('checkbox')
    const createdCheckbox = checkboxes[checkboxes.length - 1]
    expect(createdCheckbox).toHaveProp('focusable', false)

    await pressRowByTitle(NEW_PLAYLIST_TITLE)
    expect(getSaveButton()).toBeEnabled()
  })
})

const findInputHost = () =>
  screen.root?.queryAll(node => node.props.focusable === true && node.props.accessible === false)[0]

const focusElement = async (node: Parameters<typeof fireEvent>[0]) => {
  await act(async () => {
    fireEvent(node, 'focus')
  })
}

describe('<AddToPlaylistModal> TV create-form focus chain', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTVEventHandler.mockClear()
    mockedRequestNativeFocus.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  const openTvForm = async (ctx: ReturnType<typeof createCtx>) => {
    markPlaylistsLoaded(ctx)
    await renderModal(ctx)
    const guide = findFocusGuide()
    if (!guide) throw new Error('the modal focus guide was not rendered')
    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 240, width: 320 } } })
    })
    mockedRequestNativeFocus.mockClear()
    await pressCreatePlaylist()
  }

  test('autofocuses the name input when the create form opens', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)

    expect(mockedRequestNativeFocus).toHaveBeenCalled()
    expect(mockedRequestNativeFocus.mock.calls.at(-1)?.[0]?.props?.accessibilityLabel).toBe(
      NAME_LABEL,
    )
  })

  test('focuses the name input when its focusable host receives focus', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    mockedRequestNativeFocus.mockClear()

    await focusElement(host)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })

  test('points Down from the close button and Up from the footer at the input host', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const inputTag = findNodeHandle(mockedRequestNativeFocus.mock.calls.at(-1)?.[0])
    const closeButton = screen.getByRole('button', { name: RETURN_LABEL })
    const cancelButton = screen.getByRole('button', { name: CANCEL_LABEL })
    const createButton = screen.getByRole('button', { name: CREATE_LABEL })
    const hostTag = closeButton.props.nextFocusDown

    expect(typeof hostTag).toBe('number')
    expect(hostTag).not.toBe(inputTag)
    expect(findInputHost()).toBeTruthy()
    expect(cancelButton.props.nextFocusUp).toBe(hostTag)
    expect(createButton.props.nextFocusUp).toBe(hostTag)
  })

  test('lands Down from the close button on the focused input through its host', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const closeButton = screen.getByRole('button', { name: RETURN_LABEL })
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    expect(typeof closeButton.props.nextFocusDown).toBe('number')
    mockedRequestNativeFocus.mockClear()

    await focusElement(host)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })

  test('points the input host Down at the primary create action', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    await focusElement(screen.getByLabelText(NAME_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    const primaryNode = mockedRequestNativeFocus.mock.calls[0]?.[0]
    expect(typeof host.props.nextFocusDown).toBe('number')
    expect(host.props.nextFocusDown).toBe(findNodeHandle(primaryNode))
  })

  test('routes Down from the name input onto the primary create action', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const input = screen.getByLabelText(NAME_LABEL)
    await focusElement(input)
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    const target = mockedRequestNativeFocus.mock.calls[0][0]
    expect(target).not.toBe(input)
    expect(target?.props?.accessibilityRole).toBe('button')
  })

  test('routes Up from the name input onto the close button', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    await focusElement(screen.getByLabelText(NAME_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(RETURN_LABEL)
  })

  test('suppresses the landing key-up bounce off the input after the host focused it', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTvForm(ctx)
    const host = findInputHost()
    if (!host) throw new Error(INPUT_HOST_MISSING)
    await focusElement(host)
    await focusElement(screen.getByLabelText(NAME_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
  })
})

describe('<AddToPlaylistModal> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves playlist rows inside the sheet chain and skips the list on Tab', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    isKeyboardFocusAtom(ctx, true)
    const sheetMenuNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    await renderWithProviders(
      <>
        <AddToPlaylistModal
          visible
          onClose={mockOnClose}
          state={{ kind: 'sermon', sermon: SERMON }}
        />
        <FocusChainProbe slot='sheetMenu' node={sheetMenuNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    const rows = getRows()
    expect(rows).toHaveLength(2)
    const baseBackground = StyleSheet.flatten(rows[1]?.props.style)?.backgroundColor

    expect(rows[0]?.props.tabIndex).toBe(0)
    expect(rows[1]?.props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    expect(StyleSheet.flatten(getRows()[0]?.props.style)?.backgroundColor).not.toBe(baseBackground)
    expect(StyleSheet.flatten(getRows()[1]?.props.style)?.backgroundColor).toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(getRows()[1]?.props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(sheetMenuNode.focus).not.toHaveBeenCalled()
    expect(getRows()[1]?.props.tabIndex).toBe(0)

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(getRows()[0]?.props.tabIndex).toBe(0)

    await act(async () => {
      getRows()[0]?.props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(getRows()[0]?.props.tabIndex).toBe(0)
      expect(getRows()[1]?.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(getRows()[0]?.props.style)?.backgroundColor).toBe(baseBackground)
    } finally {
      env.restore()
    }
  })
})

const nodeText = (node: unknown): string => {
  const extract = (value: unknown): string => {
    if (typeof value === 'string') return value
    if (Array.isArray(value)) return value.map(extract).join(' ')
    if (value !== null && typeof value === 'object' && 'props' in value)
      return extract((value as { props: { children?: unknown } }).props.children)
    return ''
  }
  return extract((node as { props?: { children?: unknown } } | null)?.props?.children)
}

const focusTargetLabel = (node: unknown): string => {
  if (node === null || typeof node !== 'object') return ''
  const props = (node as { props?: { accessibilityLabel?: string } }).props
  return props?.accessibilityLabel ?? nodeText(node)
}

const lastFocusTarget = (): unknown => mockFocusDomNode.mock.calls.at(-1)?.[0]

const pressTab = async (button: Parameters<typeof fireEvent>[0], shiftKey = false) => {
  const props = (
    button as {
      props?: { onKeyDown?: (event: unknown) => void; onKeyDownCapture?: (event: unknown) => void }
    }
  ).props
  const handler = props?.onKeyDown ?? props?.onKeyDownCapture
  if (!handler) throw new Error('the button has no web keydown handler')
  await act(async () => {
    handler(createKeyDownEvent('Tab', { shiftKey }))
  })
}

describe('<AddToPlaylistModal> web keyboard focus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('keyboard-open lands focus on the plus button, not the first control', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    isKeyboardFocusAtom(ctx, true)

    await renderModal(ctx)

    expect(mockFocusDomNode).toHaveBeenCalled()
    expect(focusTargetLabel(lastFocusTarget())).toContain(CREATE_PLAYLIST_LABEL)
  })

  test('pointer-open does not steal focus onto the plus button', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    isKeyboardFocusAtom(ctx, false)

    await renderModal(ctx)

    expect(mockFocusDomNode).not.toHaveBeenCalled()
  })

  test('Cancel with Save disabled returns focus to the plus button', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    await renderModal(ctx)
    mockFocusDomNode.mockClear()

    await pressTab(screen.getByRole('button', { name: CANCEL_LABEL }))

    expect(mockFocusDomNode).toHaveBeenCalledTimes(1)
    expect(focusTargetLabel(lastFocusTarget())).toContain(CREATE_PLAYLIST_LABEL)
  })

  test('after the draft changes, Cancel passes focus to the enabled Save button', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    await renderModal(ctx)
    await pressRow(0)
    expect(getSaveButton()).toBeEnabled()
    mockFocusDomNode.mockClear()

    await pressTab(screen.getByRole('button', { name: CANCEL_LABEL }))

    expect(mockFocusDomNode).toHaveBeenCalledTimes(1)
    expect(focusTargetLabel(lastFocusTarget())).toContain(SAVE_LABEL)
  })

  test('Shift+Tab from the plus button wraps to Cancel-or-Save', async () => {
    const ctx = createCtx()
    seedPlaylists(ctx, [SERMON])
    await renderModal(ctx)
    mockFocusDomNode.mockClear()

    await pressTab(getCreateButton(), true)
    expect(focusTargetLabel(lastFocusTarget())).toContain(CANCEL_LABEL)

    await pressRow(0)
    mockFocusDomNode.mockClear()
    await pressTab(getCreateButton(), true)
    expect(focusTargetLabel(lastFocusTarget())).toContain(SAVE_LABEL)
  })
})

describe('<AddToPlaylistModal> TV action cycle', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseTVEventHandler.mockClear()
    mockedRequestNativeFocus.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  const openTv = async (ctx: ReturnType<typeof createCtx>) => {
    markPlaylistsLoaded(ctx)
    await renderModal(ctx)
    const guide = findFocusGuide()
    if (!guide) throw new Error('the modal focus guide was not rendered')
    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 240, width: 320 } } })
    })
  }

  test('claims the first focus on the plus button when the modal opens', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTv(ctx)

    expect(mockedRequestNativeFocus).toHaveBeenCalled()
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(
      CREATE_PLAYLIST_LABEL,
    )
  })

  test('Cancel routes Right to Plus while Save is disabled, then to Save when enabled', async () => {
    const ctx = createCtx()
    seedFavoritesOnly(ctx)

    await openTv(ctx)
    const plusTag = findNodeHandle(mockedRequestNativeFocus.mock.calls[0][0])
    const cancel = screen.getByRole('button', { name: CANCEL_LABEL })
    expect(cancel.props.nextFocusRight).toBe(plusTag)

    await pressRow(0)
    expect(getSaveButton()).toBeEnabled()

    const save = screen.getByRole('button', { name: SAVE_LABEL })
    expect(typeof cancel.props.nextFocusRight).toBe('number')
    expect(cancel.props.nextFocusRight).not.toBe(plusTag)
    expect(save.props.nextFocusRight).toBe(plusTag)
    expect(save.props.nextFocusLeft).not.toBe(plusTag)
  })
})
