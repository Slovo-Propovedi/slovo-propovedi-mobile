import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { CreateLocalPlaylistModal } from './CreateLocalPlaylistModal'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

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

const mockPush = jest.fn()
const mockCreateLocalPlaylist = jest.fn()

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }))

jest.mock('entities/playlist/createLocalPlaylist', () => {
  const { action } = jest.requireActual('@reatom/framework')
  return {
    createLocalPlaylist: action(
      (_ctx: unknown, input: unknown) => mockCreateLocalPlaylist(input),
      'createLocalPlaylistMock',
    ),
  }
})

jest.mock('entities/playlist/model', () => {
  const { action, atom } = jest.requireActual('@reatom/framework')
  const actual = jest.requireActual('entities/playlist/model')
  return {
    ...actual,
    loadMyPlaylists: action(() => Promise.resolve([]), 'loadMyPlaylistsMock'),
    myPlaylistsLoadedAtom: atom(true, 'myPlaylistsLoadedAtomMock'),
  }
})

const NAME_LABEL = 'Название'
const SUBMIT_LABEL = 'Создать'
const PLAYLIST_TITLE = 'Мой плейлист'

const createDeferred = () => {
  let resolve: (created: { id: string }) => void = () => undefined
  const promise = new Promise<{ id: string }>(r => {
    resolve = r
  })
  return { promise, resolve }
}

const getSubmitButton = () => screen.getByRole('button', { name: SUBMIT_LABEL })

const changeTitle = async (text: string) => {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText(NAME_LABEL), text)
  })
}

const pressSubmit = async () => {
  await act(async () => {
    fireEvent.press(getSubmitButton())
  })
}

describe('<CreateLocalPlaylistModal>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreateLocalPlaylist.mockResolvedValue({ id: 'new-id' })
  })

  test('creates a trimmed playlist, closes the form and navigates to it', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

    await changeTitle(`  ${PLAYLIST_TITLE}  `)
    await pressSubmit()

    await waitFor(() => expect(mockCreateLocalPlaylist).toHaveBeenCalledTimes(1))
    expect(mockCreateLocalPlaylist).toHaveBeenCalledWith({ sermonIds: [], title: PLAYLIST_TITLE })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith({
      params: { playlist: 'new-id' },
      pathname: '/listen/playlist',
    })
  })

  test('marks the submit button disabled while a create is in flight', async () => {
    const deferred = createDeferred()
    mockCreateLocalPlaylist.mockImplementationOnce(() => deferred.promise)
    const onClose = jest.fn()
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

    await changeTitle(PLAYLIST_TITLE)
    await pressSubmit()

    expect(getSubmitButton()).toBeDisabled()

    await act(async () => {
      deferred.resolve({ id: 'new-id' })
    })

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  test('does not submit while the title is blank', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={jest.fn()} />)

    await changeTitle('   ')
    await pressSubmit()

    expect(mockCreateLocalPlaylist).not.toHaveBeenCalled()
  })

  test('submits on Enter from the title field', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

    await changeTitle(PLAYLIST_TITLE)
    await act(async () => {
      fireEvent(screen.getByLabelText(NAME_LABEL), 'submitEditing')
    })

    await waitFor(() => expect(mockCreateLocalPlaylist).toHaveBeenCalledTimes(1))
    expect(mockCreateLocalPlaylist).toHaveBeenCalledWith({ sermonIds: [], title: PLAYLIST_TITLE })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('does not render the form while hidden', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
  })
})

describe('<CreateLocalPlaylistModal> TV focus scope', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockedRequestNativeFocus.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  test('autofocuses the playlist name input on TV', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={jest.fn()} />)

    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('the focus guide was not rendered')

    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 200, width: 320 } } })
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })

  test('corrects Up from Create synchronously onto the name input when native skips it', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={jest.fn()} />)
    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('the focus guide was not rendered')
    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 200, width: 320 } } })
    })
    await changeTitle(PLAYLIST_TITLE)
    const createButton = getSubmitButton()
    await act(async () => {
      fireEvent(createButton, 'focus')
    })
    await act(async () => {
      fireEvent(createButton, 'blur')
    })
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })
})
