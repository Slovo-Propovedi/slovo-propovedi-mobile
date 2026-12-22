import { createCtx } from '@reatom/framework'
import { act, fireEvent, waitFor } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { sermonsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { mockConsole, renderHookWithProviders, renderWithProviders } from 'shared/mocks'
import { useAdminSermonDetail } from '../lib/useAdminSermonDetail'
import { AdminSermonDetailScreen } from './AdminSermonDetailScreen'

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
const mockBack = jest.fn()
const mockPush = jest.fn()
const mockSeekTo = jest.fn().mockResolvedValue(undefined)

jest.mock('shared/api', () => ({
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindOne: mockFindOne,
      sermonControllerRemove: mockRemove,
    }),
  },
}))

// expo-audio pulls in a native module that throws at import in Jest; stub the
// hooks the audio preview relies on.
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ pause: jest.fn(), play: jest.fn(), seekTo: mockSeekTo }),
  useAudioPlayerStatus: () => ({
    currentTime: 0,
    duration: 0,
    playing: false,
  }),
}))

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    router: { push: (...args: unknown[]) => mockPush(...args) },
    // Edit now lives in the header (headerRight). Render it so the test can press it.
    Stack: {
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
    useLocalSearchParams: () => ({ id: 's1' }),
    useRouter: () => ({ back: mockBack, push: mockPush }),
  }
})

const buildSermon = (overrides = {}) =>
  sermonsMocks.getSermonControllerFindOneResponseMock({
    artist: 'Иоанн',
    audioUrl: 'audio.mp3',
    book: 'Иоанна',
    chapter: 3,
    id: 's1',
    textFileUrl: null,
    title: 'Сила веры',
    verse: 16,
    youtubeUrl: null,
    ...overrides,
  })

const buildSermonWithPlaylists = () => {
  const sermon = buildSermon()
  sermon.playlists = [sermon.playlists[0]]

  return sermon
}

const TIMECODED_DESCRIPTION = 'Разбор текста. Тайм-коды: 5:00 вступление'
const TIMECODE_LINK_LABEL = 'Перейти к 5:00'
const TIMECODE_SEEK_SECONDS = 300

describe('<AdminSermonDetailScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders the sermon hero, subtitle and description', async () => {
    mockFindOne.mockResolvedValue(buildSermon({ description: 'Разбор текста' }))

    const { findByText } = await renderWithProviders(<AdminSermonDetailScreen />)

    expect(await findByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(await findByText('Сила веры')).toBeTruthy()
    expect(await findByText('Иоанн · Иоанна 3:16')).toBeTruthy()
    expect(await findByText('Разбор текста')).toBeTruthy()
  })

  test('seeks the audio player when a description timecode is pressed', async () => {
    mockFindOne.mockResolvedValue(buildSermon({ description: TIMECODED_DESCRIPTION }))

    const { findByRole } = await renderWithProviders(<AdminSermonDetailScreen />)
    fireEvent.press(await findByRole('link', { name: TIMECODE_LINK_LABEL }))

    expect(mockSeekTo).toHaveBeenCalledWith(TIMECODE_SEEK_SECONDS)
  })

  test('reports a failed timecode seek without crashing', async () => {
    const { error: consoleError } = mockConsole('error')
    mockFindOne.mockResolvedValue(buildSermon({ description: TIMECODED_DESCRIPTION }))
    mockSeekTo.mockRejectedValueOnce(new Error('seek boom'))

    const { findByRole } = await renderWithProviders(<AdminSermonDetailScreen />)
    await fireEvent.press(await findByRole('link', { name: TIMECODE_LINK_LABEL }))

    await waitFor(() =>
      expect(consoleError).toHaveBeenCalledWith(
        '[SermonDescriptionCard] timecode seek failed:',
        expect.any(Error),
      ),
    )
  })

  test('renders a plain description when the sermon has no audio', async () => {
    mockFindOne.mockResolvedValue(
      buildSermon({ audioUrl: null, description: TIMECODED_DESCRIPTION }),
    )

    const { findByText, queryByRole } = await renderWithProviders(<AdminSermonDetailScreen />)

    expect(await findByText(TIMECODED_DESCRIPTION)).toBeTruthy()
    expect(queryByRole('link', { name: /Перейти к/ })).toBeNull()
  })

  test('navigates to the playlist detail when a playlist row is pressed', async () => {
    const sermon = buildSermonWithPlaylists()
    const playlist = sermon.playlists[0]
    mockFindOne.mockResolvedValue(sermon)

    const { findByText } = await renderWithProviders(<AdminSermonDetailScreen />)
    fireEvent.press(await findByText(playlist.title))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: playlist.id },
      pathname: '/admin/playlists/[id]',
    })
  })

  test('navigates to the edit screen from the header action', async () => {
    mockFindOne.mockResolvedValue(buildSermon())

    const { findByLabelText } = await renderWithProviders(<AdminSermonDetailScreen />)
    fireEvent.press(await findByLabelText('Редактировать'))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: 's1' },
      pathname: '/admin/sermons/[id]/edit',
    })
  })

  test('removes the sermon through the detail hook', async () => {
    mockFindOne.mockResolvedValue(buildSermon())
    mockRemove.mockResolvedValue(undefined)

    const { result } = await renderHookWithProviders(() => useAdminSermonDetail('s1'))
    await waitFor(() => expect(result.current.sermon).not.toBeNull())

    let removed = false
    await act(async () => {
      removed = await result.current.remove()
    })

    expect(mockRemove).toHaveBeenCalledWith('s1')
    expect(removed).toBe(true)
  })

  test('flags a missing sermon when loading fails', async () => {
    mockFindOne.mockRejectedValue(new Error('boom'))

    const { result } = await renderHookWithProviders(() => useAdminSermonDetail('s1'))

    await waitFor(() => expect(result.current.isNotFound).toBe(true))
    expect(result.current.sermon).toBeNull()
  })
})

describe('<AdminSermonDetailScreen> web roving playlist list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves playlist rows, skips the list on Tab and follows the admin page chain', async () => {
    const sermon = buildSermonWithPlaylists()
    const source = sermon.playlists[0]
    if (!source) throw new Error('sermon mock must carry a playlist')
    sermon.playlists = [
      { ...source, id: 'p1', title: 'Плейлист 1' },
      { ...source, id: 'p2', title: 'Плейлист 2' },
    ]
    mockFindOne.mockResolvedValue(sermon)
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const pageActionNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    const renderTree = (probeVersion: number) => (
      <>
        <AdminSermonDetailScreen />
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
    await findByText('Плейлист 1')
    await findByText('Плейлист 2')
    // The screen header remounts on load; re-register the probes so they stay
    // the newest chain entries after the header action.
    await rerender(renderTree(2))
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Плейлист 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement('Плейлист 1').props.style)?.backgroundColor,
    ).not.toBe(baseBackground)
    expect(StyleSheet.flatten(findRowedElement('Плейлист 2').props.style)?.backgroundColor).toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(pageActionNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Плейлист 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Плейлист 1').props.tabIndex).toBe(0)
      expect(findRowedElement('Плейлист 2').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Плейлист 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
