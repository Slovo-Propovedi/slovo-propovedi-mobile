import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { findNodeHandle, Platform, StyleSheet } from 'react-native'
import { createKeyDownEvent } from 'shared/lib/testing/createKeyEvent'
import { installFakeDom } from 'shared/lib/testing/installFakeDom'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { CreateLocalPlaylistModal } from './CreateLocalPlaylistModal'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => {
  const ids = new WeakMap<object, number>()
  let nextId = 800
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
const FORM_TITLE = 'Новый плейлист'
const CANCEL_LABEL = 'Отмена'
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

  test('renders a cancel action that closes without creating a playlist', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: CANCEL_LABEL }))
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(mockCreateLocalPlaylist).not.toHaveBeenCalled()
    expect(mockPush).not.toHaveBeenCalled()
  })

  test('renders a close X that closes the modal', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

    await fireEvent.press(screen.getByLabelText('Закрыть'))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(mockCreateLocalPlaylist).not.toHaveBeenCalled()
  })

  test('autofocuses the name input on web when the modal opens', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(<CreateLocalPlaylistModal visible onClose={jest.fn()} />)

      expect(screen.getByLabelText(NAME_LABEL).props.autoFocus).toBe(true)
    } finally {
      restorePlatform.restore()
    }
  })

  test('closes on web Escape without creating a playlist', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderWithProviders(<CreateLocalPlaylistModal visible onClose={onClose} />)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(mockCreateLocalPlaylist).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('does not render the form while hidden', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
  })

  test('keeps a readable minimum width instead of stretching to the modal shell', async () => {
    await renderWithProviders(<CreateLocalPlaylistModal visible onClose={jest.fn()} />)

    const container = StyleSheet.flatten(screen.getByText(FORM_TITLE).parent?.parent?.props.style)

    expect(container.minWidth).toBe(MODAL_MIN_WIDTH)
    expect(container.width).toBeUndefined()
  })
})

const findInputHost = () =>
  screen.root?.queryAll(node => node.props.focusable === true && node.props.accessible === false)[0]

const focusElement = async (node: Parameters<typeof fireEvent>[0]) => {
  await act(async () => {
    fireEvent(node, 'focus')
  })
}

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

  const openDialog = async () => {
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
  }

  test('autofocuses the playlist name input on TV', async () => {
    await openDialog()

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })

  test('points Up from Create and Cancel at the focusable input host', async () => {
    await openDialog()
    const inputTag = findNodeHandle(mockedRequestNativeFocus.mock.calls.at(-1)?.[0])
    const hostTag = getSubmitButton().props.nextFocusUp
    const cancel = screen.getByRole('button', { name: CANCEL_LABEL })

    expect(typeof hostTag).toBe('number')
    expect(hostTag).not.toBe(inputTag)
    expect(cancel.props.nextFocusUp).toBe(hostTag)
    expect(findInputHost()).toBeTruthy()
  })

  test('focuses the name input when its focusable host receives focus', async () => {
    await openDialog()
    const host = findInputHost()
    if (!host) throw new Error('the input host was not rendered')
    mockedRequestNativeFocus.mockClear()

    await focusElement(host)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus.mock.calls[0][0]?.props?.accessibilityLabel).toBe(NAME_LABEL)
  })

  test('points the input host Down at the primary create action', async () => {
    await openDialog()
    const host = findInputHost()
    if (!host) throw new Error('the input host was not rendered')
    await focusElement(screen.getByLabelText(NAME_LABEL))
    mockedRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    const primaryNode = mockedRequestNativeFocus.mock.calls[0]?.[0]
    expect(typeof host.props.nextFocusDown).toBe('number')
    expect(host.props.nextFocusDown).toBe(findNodeHandle(primaryNode))
  })
})
