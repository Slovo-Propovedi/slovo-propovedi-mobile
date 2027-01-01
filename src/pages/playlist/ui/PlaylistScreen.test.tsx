import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { Platform, FlatList as RNFlatList, StyleSheet, UIManager } from 'react-native'
import { useTourActionRegistrar } from 'features/onboarding'
import {
  FAVORITES_PLAYLIST,
  myPlaylistsAtom,
  myPlaylistsLoadedAtom,
  type PlaylistData,
  playlistHandoffAtom,
} from 'entities/playlist'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { type AudioPlayerData, toAudioPlayerData } from 'entities/sermon'
import { renderWithProviders, setupFakeTimers, teardownFakeTimers } from 'shared/mocks'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { isOnlineAtom } from 'shared/model'
import { SLIDER_REST_INSET } from 'shared/ui'
import {
  BAR_OUTER_GAP,
  BAR_TOP_ISLAND_MARGIN,
  WIDE_BAR_ROW_HEIGHT,
  WIDE_TOP_ROW_OFFSET,
} from 'shared/ui/layout'
import { PLAYLIST_CONTENT_GAP } from '../lib/searchPillStretch'
import { playlistSearchQueryAtom } from '../model'
import { PlaylistScreen } from './PlaylistScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({
      backgroundColor,
      children,
      edges,
    }: {
      backgroundColor?: string
      children: React.ReactNode
      edges?: string[]
    }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        <Text>{`INSET_BACKGROUND:${String(backgroundColor)}`}</Text>
        {children}
      </>
    ),
  }
})

/* ── Mocks ─────────────────────────────────────────────────────────── */

let mockWindowWidth = 390

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 844, width: mockWindowWidth }),
}))

const mockParams: {
  custom?: string
  playlist?: string
  sermons?: string
  title?: string
} = { playlist: 'pl-1' }
const mockSetOptions = jest.fn()
const mockReplace = jest.fn()
const mockResolvePlaylistFromCache = jest.fn()
const mockTogglePlaylistSermon = jest.fn()
const mockUseIsLocalPlaylist = jest.fn()
const mockOpenAddAllToPlaylist = jest.fn()
const mockOpenAddToPlaylist = jest.fn()
const mockUseScreenTransitionTracking = jest.fn()
const mockCanGoBack = jest.fn(() => false)
const mockPathname = jest.fn(() => '/listen')
const mockRouterBack = jest.fn()
const mockRouterPush = jest.fn()
const mockRouterReplace = jest.fn()
const mockOpenShareModal = jest.fn()
const mockUsePlaylistCacheStatus = jest.fn(() => ({
  allCached: false,
  cachedCount: 0,
  totalCount: 2,
}))

jest.mock('../lib/usePlaylistCacheStatus', () => ({
  usePlaylistCacheStatus: () => mockUsePlaylistCacheStatus(),
}))
const mockUsePlaylistShare = jest.fn((..._args: unknown[]) => ({
  canShare: true,
  closeShareModal: jest.fn(),
  copyShareLink: jest.fn(),
  isShareModalVisible: false,
  openShareModal: mockOpenShareModal,
  sendShareLink: jest.fn(),
  shareUrl: null,
}))

// The tour drives the row menu through the screen's registrations; the modal
// itself is irrelevant here, so keep it unmounted and spy on the open handler.
jest.mock('features/add-to-playlist', () => ({
  useAddToPlaylistModal: () => ({
    modal: null,
    openAddAllToPlaylist: mockOpenAddAllToPlaylist,
    openAddToPlaylist: mockOpenAddToPlaylist,
  }),
}))

// Keep the real onboarding UI but surface target ids as text and spy on the
// action registrar so tests can invoke what the tour would perform.
jest.mock('features/onboarding', () => {
  const actual = jest.requireActual('features/onboarding')
  const { Text } = jest.requireActual('react-native')
  return {
    ...actual,
    OnboardingTarget: ({ children, id }: { children: React.ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{`ONBOARDING_TARGET:${id}`}</Text>}
        {children}
      </>
    ),
    useTourActionRegistrar: jest.fn(),
  }
})

jest.mock('expo-router', () => ({
  router: {
    back: () => mockRouterBack(),
    canGoBack: () => mockCanGoBack(),
    replace: (href: unknown) => mockRouterReplace(href),
  },
  useIsFocused: () => true,
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ setOptions: mockSetOptions }),
  usePathname: () => mockPathname(),
  useRouter: () => ({ push: mockRouterPush, replace: mockReplace, setParams: jest.fn() }),
}))

jest.mock('../lib/usePlaylistShare', () => ({
  usePlaylistShare: (...args: unknown[]) => mockUsePlaylistShare(...args),
}))

jest.mock('expo-router/react-navigation', () => ({
  useHeaderHeight: () => 100,
}))

jest.mock('shared/routing', () => ({
  ...jest.requireActual('shared/routing'),
  useScreenTransitionTracking: () => mockUseScreenTransitionTracking(),
}))

jest.mock('entities/section', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { dynamicSectionsAtom: atom([], 'testDynamicSectionsAtom') }
})

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'testCurrentAudioAtom'),
    currentPlaylistAtom: atom(null, 'testCurrentPlaylistAtom'),
    durationAtom: atom(0, 'testDurationAtom'),
    isPlayingAtom: atom(false, 'testIsPlayingAtom'),
    positionAtom: atom(0, 'testPositionAtom'),
    // usePlaylistClearMenu wraps this via useAction; the real close-player path
    // is covered by the entity tests, so a no-op is enough here.
    resetPlaybackAction: jest.fn(),
    usePlayNewSermon: jest.fn(() => jest.fn()),
  }
})

jest.mock('entities/listening-history', () => {
  const actual = jest.requireActual('entities/listening-history')
  return {
    ...actual,
    buildHistoryMenuActions: jest.fn(() => []),
    flushHistoryProgressAction: jest.fn(),
    useHistoryProgressMap: jest.fn(() => new Map()),
    useHistorySermonIds: jest.fn(() => new Set()),
  }
})

jest.mock('entities/playlist', () => {
  const { action } = jest.requireActual('@reatom/framework')
  const actual = jest.requireActual('entities/playlist')
  return {
    ...actual,
    // The screen hydrates myPlaylistsAtom on mount; a no-op keeps the seeded atom
    // intact so reload tests can craft the stored state explicitly.
    loadMyPlaylists: action(() => Promise.resolve([]), 'loadMyPlaylistsMock'),
    togglePlaylistSermon: (...args: unknown[]) => mockTogglePlaylistSermon(...args),
    useIsLocalPlaylist: (id: string) => mockUseIsLocalPlaylist(id),
  }
})

jest.mock('entities/offline-cache', () => {
  const actual = jest.requireActual('entities/offline-cache')
  return {
    ...actual,
    audioCacheService: {
      ...actual.audioCacheService,
      isCached: jest.fn().mockResolvedValue(false),
    },
    useTrackItemCache: jest.fn(() => ({
      isCached: false,
      isCacheDisabled: false,
      isDownloading: false,
      isQueued: false,
      isSermonCachingEnabled: true,
      progressValue: -1,
      toggleCache: jest.fn(),
      visualState: 'cloud',
    })),
  }
})

jest.mock('../lib/PlaylistOfflineService', () => ({
  playlistOfflineService: {
    addPlaylistToOffline: jest.fn().mockResolvedValue(undefined),
    cancelPlaylistOfflineAdd: jest.fn(),
    clearError: jest.fn(),
    getError: jest.fn(() => null),
  },
}))

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View } = jest.requireActual('react-native')
  return { ...actual, CoverImage: () => <View /> }
})

jest.mock('shared/ui/menu', () => {
  const { Fragment } = jest.requireActual('react')
  const { Pressable, Text, View: MockView } = jest.requireActual('react-native')
  return {
    ...jest.requireActual('shared/ui/menu'),
    MenuDropdown: ({
      groups = [],
      onClose,
      renderItem,
      visible,
    }: {
      groups?: Array<Array<{ disabled?: boolean; onPress: () => void; text: string }>>
      onClose: () => void
      renderItem?: (row: React.ReactElement, item: object) => React.ReactElement
      visible: boolean
    }) => {
      if (!visible) return null
      return (
        <MockView testID='menu-dropdown'>
          <MockView testID='backdrop' onTouchEnd={onClose} />
          {groups.map((group, groupIndex) => (
            <Fragment key={groupIndex}>
              {group.map((item, index) => {
                const row = (
                  <Pressable
                    disabled={item.disabled}
                    onPress={() => {
                      if (item.disabled) return
                      item.onPress()
                      onClose()
                    }}
                  >
                    <Text>{item.text}</Text>
                  </Pressable>
                )
                return <Fragment key={index}>{renderItem ? renderItem(row, item) : row}</Fragment>
              })}
            </Fragment>
          ))}
        </MockView>
      )
    },
    useMenuTriggerFade: () => ({}),
  }
})

jest.mock('expo-blur', () => {
  const { View } = jest.requireActual('react-native')
  return { BlurTargetView: View, BlurView: View }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const MOCK_PALETTE = {
  bottomColor: '#123456',
  colors: {
    isDark: true,
    separator: 'rgba(255, 255, 255, 0.2)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.75)',
  },
}

jest.mock('../lib/useArtworkPalette', () => ({
  useArtworkPalette: () => MOCK_PALETTE,
}))

jest.mock('entities/track-list', () => {
  const { Fragment, useEffect, useState } = jest.requireActual('react')
  const { Pressable, Text, View } = jest.requireActual('react-native')
  return {
    createTracksListStyles: () => ({
      container: {},
      divider: { height: 1, marginLeft: 86, marginRight: 0 },
    }),
    TRACK_LIST_ITEM_SIZES: { albumArtSize: 48 },
    TracksListItem: ({
      artwork,
      backgroundColor,
      bindMenuOpener,
      isAudioPlaying,
      leadingMenuActions,
      menuActions,
      onPress,
      renderMenuItem,
      textColor,
      title,
      variant,
    }: {
      artwork?: null | string
      audioUrl?: null | string
      backgroundColor?: string
      bindMenuOpener?: (controls: { close: () => void; open: () => void }) => void
      isAudioPlaying?: boolean
      leadingMenuActions?: Array<{ text: string }>
      menuActions?: Array<{ onboardingTargetId?: string; onPress: () => void; text: string }>
      onPress?: () => void
      renderMenuItem?: (row: React.ReactNode, item: object) => React.ReactNode
      textColor?: string
      title: string
      variant?: string
    }) => {
      const [isMenuOpen, setIsMenuOpen] = useState(false)

      useEffect(() => {
        bindMenuOpener?.({
          close: () => setIsMenuOpen(false),
          open: () => setIsMenuOpen(true),
        })
      }, [bindMenuOpener])

      return (
        <Pressable onPress={onPress} testID='tracks-list-item'>
          <View>
            <Text>{title}</Text>
            <Text>{`variant:${variant}`}</Text>
            <Text>{`textColor:${textColor}`}</Text>
            <Text>{`backgroundColor:${backgroundColor ?? 'none'}`}</Text>
            <Text>{`artwork:${artwork ?? 'none'}`}</Text>
            {leadingMenuActions?.map(action => (
              <Text key={action.text}>{action.text}</Text>
            ))}
            {menuActions?.map(action => {
              const row = (
                <Pressable onPress={action.onPress}>
                  <Text>{action.text}</Text>
                </Pressable>
              )
              return (
                <Fragment key={action.text}>
                  {renderMenuItem ? renderMenuItem(row, action) : row}
                </Fragment>
              )
            })}
            {isMenuOpen && <Text>row-menu-open</Text>}
            {isAudioPlaying && <Text testID={`playing-indicator-${title}`}>playing</Text>}
          </View>
        </Pressable>
      )
    },
    TracksListSkeleton: ({ rowCount = 6 }: { rowCount?: number }) => (
      <View testID='tracks-list-skeleton'>
        {Array.from({ length: rowCount }, (_, index) => (
          <View key={index} testID='tracks-list-item-skeleton' />
        ))}
      </View>
    ),
  }
})

jest.mock('../lib/resolvePlaylistFromCache', () => ({
  resolvePlaylistFromCache: (...args: unknown[]) => mockResolvePlaylistFromCache(...args),
}))

jest.mock('shared/ui/collapsing-navbar-driver', () => ({
  useCollapsingNavbarDriver: () => ({ headerBgOpacity: 0 }),
}))

jest.mock('react-native-reanimated', () => {
  const { FlatList, View } = jest.requireActual('react-native')

  return {
    __esModule: true,
    cancelAnimation: () => {},
    createAnimatedComponent: (Component: unknown) => Component,
    default: {
      createAnimatedComponent: (Component: unknown) => Component,
      FlatList,
      View,
    },
    Easing: {
      in: (fn: (t: number) => number) => fn,
      inOut: (fn: (t: number) => number) => fn,
      linear: () => 'linear',
      out: (fn: (t: number) => number) => fn,
      sin: () => 'sin',
    },
    interpolate: (p: number) => p,
    makeMutable: <T,>(init: T) => ({ value: init }),
    ReduceMotion: { Always: 'always', Never: 'never', System: 'system' },
    useAnimatedProps: (fn: unknown) => (typeof fn === 'function' ? fn() : {}),
    useAnimatedReaction: () => {},
    useAnimatedScrollHandler: () => jest.fn(),
    useAnimatedStyle: (fn: unknown) => (typeof fn === 'function' ? fn() : {}),
    useDerivedValue: (fn: unknown) => ({ value: typeof fn === 'function' ? fn() : undefined }),
    useSharedValue: <T,>(init: T) => ({ value: init }),
    withDelay: (_delay: number, value: unknown) => value,
    withRepeat: (value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
    withSpring: (toValue: unknown) => toValue,
    withTiming: jest.fn((toValue: unknown) => toValue),
  }
})

/* ── Fixtures ─────────────────────────────────────────────────────── */

const PLAYLIST_ID = 'pl-1'
const PLAYLIST_TITLE = 'Плейлист о вере'
const CLIENT_ARTIST = 'Клиентский Автор'
const PREACHER_FULL_NAME = 'Вовк Андрей Александрович'
const PREACHER_SHORT_NAME = 'Вовк А.А'
const SECTION_ID = 'section-1'
const SECTION_TITLE = 'Раздел'
const NOT_FOUND_TEXT = 'Плейлист не найден'
const EMPTY_TEXT = 'Этот плейлист пустой'
const PLAY_PILL_LABEL = 'Слушать плейлист'
const SCROLL_TO_LIST_LABEL = 'Показать список проповедей'
const OPEN_SEARCH_LABEL = 'Открыть поиск'
const SHOW_DESCRIPTION_LABEL = 'Показать описание полностью'
const INNER_VIEW_TAG = 555
const NATIVE_HEADER_HEIGHT = 100
const TAB_BAR_ANCHOR = NATIVE_HEADER_HEIGHT + PLAYLIST_CONTENT_GAP
const ACTION_BUTTON_CONTENT_Y = 800
const HIDDEN_BUTTON_WINDOW_Y = 40
const VISIBLE_BUTTON_WINDOW_Y = TAB_BAR_ANCHOR + 100
const PALETTE_BACKGROUND = '#123456'
const PALETTE_SEPARATOR = 'rgba(255, 255, 255, 0.2)'
const ADD_ALL_TO_OFFLINE_TEXT = 'Добавить все в офлайн'
const ADD_ALL_TO_OFFLINE_CONFIRM_TEXT = 'Добавить весь плейлист в офлайн'
const CACHE_DIALOG_TITLE = 'Добавление плейлиста в офлайн'
const CLEAR_CACHE_TEXT = 'Удалить из офлайн все'
const MENU_BUTTON_LABEL = 'Меню плейлиста'
const HEADER_SLOTS_UNSET_ERROR = 'header slots were not set via navigation options'
const FLOATING_HEADER_TEST_ID = 'playlist-floating-header'
const INFO_BLOCK_TEST_ID = 'playlist-info-block'
const PLAYING_INDICATOR_PREFIX = 'playing-indicator-'

const SERMON_1 = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/1.mp3',
  id: 'sermon-1',
  title: 'Первая проповедь',
}

const SERMON_2 = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/2.mp3',
  id: 'sermon-2',
  title: 'Вторая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: 'Описание плейлиста',
  id: PLAYLIST_ID,
  sermons: [SERMON_1, SERMON_2],
  title: PLAYLIST_TITLE,
}

const makeSection = (overrides: Partial<SectionData> = {}): SectionData => ({
  id: SECTION_ID,
  itemsSize: 'small',
  playlists: [PLAYLIST],
  title: SECTION_TITLE,
  transform: 'short',
  ...overrides,
})

/* ── Helpers ───────────────────────────────────────────────────────── */

const renderScreen = async (ctx?: ReturnType<typeof createCtx>) => {
  const c = ctx ?? createCtx()
  // The resolver suppresses notFound until myPlaylistsAtom is hydrated; the
  // screen's mount hydration is mocked to a no-op, so mark it loaded here.
  myPlaylistsLoadedAtom(c, true)
  return renderWithProviders(<PlaylistScreen />, { ctx: c })
}

const getHeaderSlot = (slot: 'headerLeft' | 'headerRight') => {
  const call = mockSetOptions.mock.calls.find(
    ([opts]: [{ headerLeft?: unknown; headerRight?: unknown }]) => typeof opts[slot] === 'function',
  )
  if (!call) throw new Error(`${slot} was not set via navigation options`)
  return call[0][slot] as ComponentType
}

const renderHeaderMenu = async (ctx: ReturnType<typeof createCtx>) => {
  const HeaderRight = getHeaderSlot('headerRight')
  return renderWithProviders(<HeaderRight />, { ctx })
}

const renderBackIsland = async (ctx: ReturnType<typeof createCtx>) => {
  const HeaderLeft = getHeaderSlot('headerLeft')
  return renderWithProviders(<HeaderLeft />, { ctx })
}

type MeasureCallback = (x: number, y: number, width: number, height: number) => void

const installMeasureMocks = ({ contentY, windowY }: { contentY: number; windowY: number }) => {
  Object.assign(UIManager, {
    measureInWindow: jest.fn((_handle: number, callback: MeasureCallback) => {
      callback(0, windowY, 60, 60)
    }),
    measureLayout: jest.fn(
      (_handle: number, _relative: number, _onFail: () => void, onSuccess: MeasureCallback) => {
        onSuccess(0, contentY, 60, 60)
      },
    ),
  })
}

/* ── Tests ─────────────────────────────────────────────────────────── */

beforeEach(() => {
  setupFakeTimers()
  mockUseIsLocalPlaylist.mockReturnValue(false)
  mockPathname.mockReturnValue('/listen')
  mockCanGoBack.mockReturnValue(false)
})

afterEach(() => {
  teardownFakeTimers()
})

describe('<PlaylistScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockWindowWidth = 390
    mockParams.playlist = PLAYLIST_ID
    delete mockParams.custom
    delete mockParams.sermons
    delete mockParams.title
  })

  test('wide layout: reserves the floating top island above the track list', async () => {
    mockWindowWidth = 1024
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { container, getByText } = await renderScreen(ctx)

    expect(getByText('INSET_EDGES:left|right')).toBeTruthy()
    // The lateral strip is painted with the artwork palette, not the theme
    // background, so a rotation's inset strip never shows as a white gutter.
    expect(getByText('INSET_BACKGROUND:#123456')).toBeTruthy()

    const lists = container.queryAll(
      node => node.props?.contentContainerStyle?.paddingTop !== undefined,
    )
    expect(lists).toHaveLength(1)
    // On TV VirtualizedList wraps the ScrollView in an auto-height focus guide;
    // a flex:1 ScrollView inside it collapses to the guide's 1 dp minHeight and
    // hides the whole list subtree. The ScrollView's own flexGrow:1 fills the
    // container, so the list style must carry no flex shorthand.
    const listStyle = StyleSheet.flatten(lists[0].props.style)
    expect(listStyle?.flex).toBeUndefined()
    expect(listStyle?.backgroundColor).toBe('transparent')
    // Test insets are zero, so the top chrome is the island row plus its gaps.
    const contentStyle = StyleSheet.flatten(lists[0].props.contentContainerStyle)
    expect(contentStyle.paddingTop).toBe(
      BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT + BAR_OUTER_GAP,
    )
    // The hairline belongs under the header, not on top of the list content.
    expect(contentStyle.borderTopWidth).toBeUndefined()
  })

  test('rules one inset hairline divider inside the header, not above the list', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { container } = await renderScreen(ctx)

    const dividers = container.queryAll(
      node =>
        node.type === 'View' &&
        StyleSheet.flatten(node.props.style)?.borderTopWidth === StyleSheet.hairlineWidth,
    )
    // The summary footer adds its own hairline at the list end; the header
    // divider is the one carrying the info-block top margin.
    const headerDividers = dividers.filter(
      divider => StyleSheet.flatten(divider.props.style)?.marginTop !== undefined,
    )

    expect(headerDividers).toHaveLength(1)
    expect(StyleSheet.flatten(headerDividers[0].props.style)).toMatchObject({
      borderTopColor: PALETTE_SEPARATOR,
      marginHorizontal: SLIDER_REST_INSET,
    })
  })

  test('paints the whole playlist content with the artwork palette background', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { container } = await renderScreen(ctx)

    const tinted = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.backgroundColor === PALETTE_BACKGROUND,
    )

    expect(tinted.length).toBeGreaterThan(0)
  })

  test('renders the playlist title and its tracks', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { getByText } = await renderScreen(ctx)

    expect(getByText(PLAYLIST_TITLE)).toBeTruthy()
    expect(getByText(SERMON_1.title)).toBeTruthy()
    expect(getByText(SERMON_2.title)).toBeTruthy()
    expect(mockUseScreenTransitionTracking).toHaveBeenCalledTimes(1)
  })

  test('opens the playlist preachers page from the summary slider title', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { getByLabelText } = await renderScreen(ctx)
    await fireEvent.press(getByLabelText('Проповедники в этом плейлисте'))

    expect(mockRouterPush).toHaveBeenCalledWith({
      params: { playlist: PLAYLIST_ID },
      pathname: '/listen/playlist-preachers',
    })
    expect(ctx.get(playlistHandoffAtom)[PLAYLIST_ID]).toEqual(PLAYLIST)
  })

  test('opens the preacher playlist from a summary slider card', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { getByText } = await renderScreen(ctx)
    await fireEvent.press(getByText(SERMON_1.artist))

    expect(mockRouterPush).toHaveBeenCalledWith({
      params: { artist: SERMON_1.artist },
      pathname: '/listen/preacher-playlist',
    })
  })

  test('opens the preacher playlist with the preacher id from a server slider card', async () => {
    const ctx = createCtx()
    const serverPlaylist: PlaylistData = {
      ...PLAYLIST,
      durationSeconds: 3600,
      preachers: [{ avatar: null, id: 'p-1', name: PREACHER_FULL_NAME }],
    }
    dynamicSectionsAtom(ctx, [makeSection({ playlists: [serverPlaylist] })])

    const { getByText } = await renderScreen(ctx)
    await fireEvent.press(getByText(PREACHER_SHORT_NAME))

    expect(mockRouterPush).toHaveBeenCalledWith({
      params: { preacher: 'p-1' },
      pathname: '/listen/preacher-playlist',
    })
  })

  test('shows the summary from the server aggregates for a server playlist', async () => {
    const ctx = createCtx()
    const serverPlaylist: PlaylistData = {
      ...PLAYLIST,
      durationSeconds: 3600,
      preachers: [{ avatar: null, id: 'p-1', name: PREACHER_FULL_NAME }],
      sermons: [
        { ...SERMON_1, artist: CLIENT_ARTIST, durationSeconds: 60 },
        { ...SERMON_2, artist: CLIENT_ARTIST, durationSeconds: 60 },
      ],
    }
    dynamicSectionsAtom(ctx, [makeSection({ playlists: [serverPlaylist] })])

    const { getByText, queryByText } = await renderScreen(ctx)

    expect(getByText('2 проповеди, 1 час')).toBeTruthy()
    expect(getByText(PREACHER_SHORT_NAME)).toBeTruthy()
    expect(queryByText(CLIENT_ARTIST)).toBeNull()
  })

  test('computes the summary client-side for a local playlist', async () => {
    const ctx = createCtx()
    const localPlaylist: PlaylistData = {
      ...PLAYLIST,
      sermons: [
        { ...SERMON_1, artist: PREACHER_FULL_NAME, durationSeconds: 90 },
        { ...SERMON_2, artist: PREACHER_FULL_NAME, durationSeconds: 30 },
      ],
    }
    dynamicSectionsAtom(ctx, [makeSection({ playlists: [localPlaylist] })])

    const { getByText } = await renderScreen(ctx)

    expect(getByText('2 проповеди, 2 минуты')).toBeTruthy()
    expect(getByText(PREACHER_SHORT_NAME)).toBeTruthy()
  })

  test('sweeps the playlist cache status once for the whole screen', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    await renderScreen(ctx)

    expect(mockUsePlaylistCacheStatus).toHaveBeenCalledTimes(1)
  })

  test('renders the track rows in the playlist variant with the palette text color', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { getAllByText } = await renderScreen(ctx)

    expect(getAllByText('variant:playlist').length).toBe(2)
    expect(getAllByText(`textColor:${MOCK_PALETTE.colors.text}`).length).toBe(2)
    expect(getAllByText(`backgroundColor:${MOCK_PALETTE.bottomColor}`).length).toBe(2)
  })

  test('uses each sermon artwork with the playlist artwork as fallback', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [
      makeSection({
        playlists: [
          {
            ...PLAYLIST,
            artwork: 'playlist-art',
            sermons: [
              { ...SERMON_1, artwork: null },
              { ...SERMON_2, artwork: 'sermon-art' },
            ],
          },
        ],
      }),
    ])

    const { getByText } = await renderScreen(ctx)

    expect(getByText('artwork:playlist-art')).toBeTruthy()
    expect(getByText('artwork:sermon-art')).toBeTruthy()
  })

  test('paints the track separators with the palette separator', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { container } = await renderScreen(ctx)

    const separators = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.backgroundColor === PALETTE_SEPARATOR,
    )

    expect(separators.length).toBeGreaterThan(0)
  })

  test('stops the track separators at the slider gutter', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { container } = await renderScreen(ctx)

    const separators = container.queryAll(
      node =>
        StyleSheet.flatten(node.props.style)?.backgroundColor === PALETTE_SEPARATOR &&
        StyleSheet.flatten(node.props.style)?.height === 1,
    )

    expect(separators.length).toBeGreaterThan(0)
    expect(StyleSheet.flatten(separators[0].props.style).marginRight).toBe(SLIDER_REST_INSET)
  })

  test('shows the not-found state when the playlist param is missing', async () => {
    mockParams.playlist = undefined

    const { getByText } = await renderScreen()

    expect(getByText(NOT_FOUND_TEXT)).toBeTruthy()
  })

  test('shows the not-found state when the playlist id is unknown', async () => {
    mockParams.playlist = 'missing-playlist'
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)

    const { findByText } = await renderScreen()

    expect(await findByText(NOT_FOUND_TEXT)).toBeTruthy()
  })

  test('paints the hero header and skeleton rows while resolving the playlist from cache', async () => {
    mockParams.playlist = 'cached-playlist'
    let resolveCache!: (p?: PlaylistData) => void
    mockResolvePlaylistFromCache.mockReturnValue(
      new Promise(resolve => {
        resolveCache = resolve
      }),
    )

    const { container, getAllByTestId, getByTestId, queryByText } = await renderScreen()
    const spinner = container.queryAll(node => node.type === 'ActivityIndicator')
    expect(spinner).toHaveLength(0)
    expect(getByTestId(INFO_BLOCK_TEST_ID)).toBeTruthy()
    expect(getAllByTestId('tracks-list-item-skeleton')).toHaveLength(6)
    expect(queryByText(NOT_FOUND_TEXT)).toBeNull()

    await act(async () => {
      resolveCache(PLAYLIST)
    })

    expect(queryByText(PLAYLIST_TITLE)).toBeTruthy()
  })

  test('paints the loading view instead of not-found while a custom link imports', async () => {
    mockParams.playlist = undefined
    mockParams.custom = ''

    const { container, getAllByTestId, getByTestId, queryByText } = await renderScreen()
    const spinner = container.queryAll(node => node.type === 'ActivityIndicator')
    expect(spinner).toHaveLength(0)
    expect(getByTestId(INFO_BLOCK_TEST_ID)).toBeTruthy()
    expect(getAllByTestId('tracks-list-item-skeleton')).toHaveLength(6)
    expect(queryByText(NOT_FOUND_TEXT)).toBeNull()
  })

  test('renders the playlist resolved from cache', async () => {
    mockParams.playlist = 'cached-playlist'
    mockResolvePlaylistFromCache.mockResolvedValue(PLAYLIST)

    const { findByText } = await renderScreen()

    expect(await findByText(PLAYLIST_TITLE)).toBeTruthy()
    expect(await findByText(SERMON_1.title)).toBeTruthy()
  })

  test('plays the tapped sermon with the playlist', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const playNewSermon = jest.fn()
    jest
      .mocked(jest.requireMock('entities/player').usePlayNewSermon as () => jest.Mock)
      .mockReturnValue(playNewSermon)

    const { getByText } = await renderScreen(ctx)
    await fireEvent.press(getByText(SERMON_1.title))

    expect(playNewSermon).toHaveBeenCalledWith({ playlist: PLAYLIST, sermon: SERMON_1 })
  })

  test('play pill plays the first playable sermon', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const playNewSermon = jest.fn()
    jest
      .mocked(jest.requireMock('entities/player').usePlayNewSermon as () => jest.Mock)
      .mockReturnValue(playNewSermon)

    const { getByRole } = await renderScreen(ctx)
    await fireEvent.press(getByRole('button', { name: PLAY_PILL_LABEL }))

    expect(playNewSermon).toHaveBeenCalledWith({ playlist: PLAYLIST, sermon: SERMON_1 })
  })

  test('disables the play pill when the playlist has nothing playable', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection({ playlists: [{ ...PLAYLIST, sermons: [] }] })])
    const playNewSermon = jest.fn()
    jest
      .mocked(jest.requireMock('entities/player').usePlayNewSermon as () => jest.Mock)
      .mockReturnValue(playNewSermon)

    const { getByRole } = await renderScreen(ctx)

    const playPill = getByRole('button', { name: PLAY_PILL_LABEL })

    await fireEvent.press(playPill)

    expect(playPill).toBeDisabled()
    expect(playPill).toHaveStyle({ opacity: 0.4 })
    expect(playNewSermon).not.toHaveBeenCalled()
  })

  test('scroll-down button scrolls past the measured header', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const scrollToOffset = jest
      .spyOn(RNFlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => {})

    try {
      const { getByLabelText, getByText } = await renderScreen(ctx)

      // Layout does not bubble, so fire it on the header wrapper itself: walk up
      // from the title to the first ancestor that measures its height (the
      // nested info-block measurement is not the scroll-to-list owner).
      const title = getByText(PLAYLIST_TITLE)
      let header = title.parent
      while (
        header &&
        (typeof header.props.onLayout !== 'function' || header.props.testID === INFO_BLOCK_TEST_ID)
      )
        header = header.parent
      if (!header) throw new Error('the measured header wrapper was not found')

      await fireEvent(header, 'layout', { nativeEvent: { layout: { height: 640 } } })
      await fireEvent.press(getByLabelText(SCROLL_TO_LIST_LABEL))

      expect(scrollToOffset).toHaveBeenCalledWith({
        animated: true,
        offset: 640 - (100 + PLAYLIST_CONTENT_GAP),
      })
    } finally {
      scrollToOffset.mockRestore()
    }
  })

  test('focus on a hero action scrolls it above the tab bar', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const scrollToOffset = jest
      .spyOn(RNFlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => {})
    const getScrollResponder = jest
      .spyOn(RNFlatList.prototype, 'getScrollResponder')
      .mockImplementation((() => ({ getInnerViewNode: () => INNER_VIEW_TAG })) as never)
    installMeasureMocks({
      contentY: ACTION_BUTTON_CONTENT_Y,
      windowY: HIDDEN_BUTTON_WINDOW_Y,
    })

    try {
      const { getByLabelText } = await renderScreen(ctx)

      await act(async () => {
        fireEvent(getByLabelText(SCROLL_TO_LIST_LABEL), 'focus', { target: 42 })
      })

      expect(scrollToOffset).toHaveBeenCalledWith({
        animated: true,
        offset: ACTION_BUTTON_CONTENT_Y - TAB_BAR_ANCHOR,
      })
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      delete (UIManager as { measureLayout?: unknown }).measureLayout
      getScrollResponder.mockRestore()
      scrollToOffset.mockRestore()
    }
  })

  test('focus on a hero action already clear of the tab bar does not scroll', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const scrollToOffset = jest
      .spyOn(RNFlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => {})
    const getScrollResponder = jest
      .spyOn(RNFlatList.prototype, 'getScrollResponder')
      .mockImplementation((() => ({ getInnerViewNode: () => INNER_VIEW_TAG })) as never)
    installMeasureMocks({
      contentY: ACTION_BUTTON_CONTENT_Y,
      windowY: VISIBLE_BUTTON_WINDOW_Y,
    })

    try {
      const { getByLabelText } = await renderScreen(ctx)

      await act(async () => {
        fireEvent(getByLabelText(PLAY_PILL_LABEL), 'focus', { target: 43 })
      })

      expect(scrollToOffset).not.toHaveBeenCalled()
    } finally {
      delete (UIManager as { measureInWindow?: unknown }).measureInWindow
      delete (UIManager as { measureLayout?: unknown }).measureLayout
      getScrollResponder.mockRestore()
      scrollToOffset.mockRestore()
    }
  })

  test('focus on the search button scrolls the page to the top', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const scrollToOffset = jest
      .spyOn(RNFlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => {})

    try {
      const { getByLabelText } = await renderScreen(ctx)

      await act(async () => {
        fireEvent(getByLabelText(OPEN_SEARCH_LABEL), 'focus')
      })

      expect(scrollToOffset).toHaveBeenCalledWith({ animated: true, offset: 0 })
    } finally {
      scrollToOffset.mockRestore()
    }
  })

  test('description expander reveals «ЕЩЁ» only when the text is clamped', async () => {
    const LONG_DESCRIPTION = 'Очень длинное описание плейлиста. '.repeat(12)
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [
      makeSection({ playlists: [{ ...PLAYLIST, description: LONG_DESCRIPTION }] }),
    ])

    const { getAllByText, getByLabelText, queryByLabelText } = await renderScreen(ctx)

    const textNodes = getAllByText(LONG_DESCRIPTION, { includeHiddenElements: true })
    const visible = textNodes.find(node => node.props.numberOfLines === 2)
    const measure = textNodes.find(node => node.props.numberOfLines === undefined)
    if (!visible || !measure)
      throw new Error(
        `description text nodes were not rendered: ${JSON.stringify(
          textNodes.map(node => ({ lines: node.props.numberOfLines })),
        )}`,
      )

    await fireEvent(visible, 'layout', { nativeEvent: { layout: { height: 42 } } })
    await fireEvent(measure, 'layout', { nativeEvent: { layout: { height: 210 } } })

    expect(getByLabelText(SHOW_DESCRIPTION_LABEL)).toBeTruthy()

    await fireEvent.press(getByLabelText(SHOW_DESCRIPTION_LABEL))

    expect(queryByLabelText(SHOW_DESCRIPTION_LABEL)).toBeNull()
  })

  test('sets both glass islands via navigation options', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    await renderScreen(ctx)

    const hasHeaderLeft = mockSetOptions.mock.calls.some(
      ([opts]: [{ headerLeft?: unknown }]) => typeof opts.headerLeft === 'function',
    )
    const hasHeaderRight = mockSetOptions.mock.calls.some(
      ([opts]: [{ headerRight?: unknown }]) => typeof opts.headerRight === 'function',
    )
    expect(hasHeaderLeft).toBe(true)
    expect(hasHeaderRight).toBe(true)
  })

  test('desktop web wide: floats the header islands on the tab top line and clears native cells', async () => {
    mockWindowWidth = 1024
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const originalOS = Platform.OS
    Platform.OS = 'web'

    try {
      const { getByTestId } = await renderScreen(ctx)

      const style = StyleSheet.flatten(getByTestId(FLOATING_HEADER_TEST_ID).props.style)
      expect(style.top).toBe(WIDE_TOP_ROW_OFFSET)

      const headerLeftCall = [...mockSetOptions.mock.calls]
        .reverse()
        .find(([opts]: [{ headerLeft?: unknown }]) => typeof opts.headerLeft === 'function')
      const headerRightCall = [...mockSetOptions.mock.calls]
        .reverse()
        .find(([opts]: [{ headerRight?: unknown }]) => typeof opts.headerRight === 'function')
      if (!headerLeftCall || !headerRightCall) throw new Error(HEADER_SLOTS_UNSET_ERROR)
      const HeaderLeft = headerLeftCall[0].headerLeft as () => unknown
      const HeaderRight = headerRightCall[0].headerRight as () => unknown
      expect(HeaderLeft()).toBeNull()
      expect(HeaderRight()).toBeNull()
      // Native-stack's Android header draws its own up-arrow unless the
      // automatic back affordance is explicitly turned off; the floating back
      // island is the only back button on this path.
      expect(headerLeftCall[0].headerBackVisible).toBe(false)
    } finally {
      Platform.OS = originalOS
    }
  })

  test('android tv wide: suppresses the native automatic back button under the floating islands', async () => {
    mockWindowWidth = 960
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const originalOS = Platform.OS
    Platform.OS = 'android'
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)

    try {
      const { getByTestId } = await renderScreen(ctx)

      expect(getByTestId(FLOATING_HEADER_TEST_ID)).toBeTruthy()

      const headerLeftCall = [...mockSetOptions.mock.calls]
        .reverse()
        .find(([opts]: [{ headerLeft?: unknown }]) => typeof opts.headerLeft === 'function')
      const headerRightCall = [...mockSetOptions.mock.calls]
        .reverse()
        .find(([opts]: [{ headerRight?: unknown }]) => typeof opts.headerRight === 'function')
      if (!headerLeftCall || !headerRightCall) throw new Error(HEADER_SLOTS_UNSET_ERROR)
      const HeaderLeft = headerLeftCall[0].headerLeft as () => unknown
      const HeaderRight = headerRightCall[0].headerRight as () => unknown
      expect(HeaderLeft()).toBeNull()
      expect(HeaderRight()).toBeNull()
      expect(headerLeftCall[0].headerBackVisible).toBe(false)
      expect(headerRightCall[0].headerBackVisible).toBe(false)
    } finally {
      isTvSpy.mockRestore()
      Platform.OS = originalOS
    }
  })

  test('compact layout: keeps the back island in the native header without hiding native chrome options', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    await renderScreen(ctx)

    const headerLeftCall = [...mockSetOptions.mock.calls]
      .reverse()
      .find(([opts]: [{ headerLeft?: unknown }]) => typeof opts.headerLeft === 'function')
    if (!headerLeftCall) throw new Error('headerLeft was not set via navigation options')
    const HeaderLeft = headerLeftCall[0].headerLeft as () => unknown
    expect(HeaderLeft()).not.toBeNull()
    expect(headerLeftCall[0].headerBackVisible).toBeUndefined()
  })

  test('native wide: keeps the native header islands without the floating overlay', async () => {
    mockWindowWidth = 1024
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    const { queryByTestId } = await renderScreen(ctx)

    expect(queryByTestId(FLOATING_HEADER_TEST_ID)).toBeNull()
    const hasHeaderLeft = mockSetOptions.mock.calls.some(
      ([opts]: [{ headerLeft?: unknown }]) => typeof opts.headerLeft === 'function',
    )
    expect(hasHeaderLeft).toBe(true)
  })

  test('shows the empty state when the playlist has no sermons', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection({ playlists: [{ ...PLAYLIST, sermons: [] }] })])

    const { getByText } = await renderScreen(ctx)

    expect(getByText(EMPTY_TEXT)).toBeTruthy()
  })

  test('shows the playing indicator only on the active track while playing', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const { currentAudioAtom, isPlayingAtom } = jest.requireMock('entities/player') as {
      currentAudioAtom: (ctx: unknown, v: AudioPlayerData | null) => unknown
      isPlayingAtom: (ctx: unknown, v: boolean) => unknown
    }

    const { getByTestId, queryByTestId } = await renderScreen(ctx)

    await act(async () => {
      currentAudioAtom(ctx, toAudioPlayerData(SERMON_1))
    })

    expect(queryByTestId(`${PLAYING_INDICATOR_PREFIX}${SERMON_1.title}`)).toBeNull()

    await act(async () => {
      isPlayingAtom(ctx, true)
    })

    expect(getByTestId(`${PLAYING_INDICATOR_PREFIX}${SERMON_1.title}`)).toBeTruthy()
    expect(queryByTestId(`${PLAYING_INDICATOR_PREFIX}${SERMON_2.title}`)).toBeNull()
  })
})

describe('<PlaylistScreen> glass top-bar islands', () => {
  const BACK_LABEL = 'Назад'
  const HELP_LABEL = 'Онбординг и помощь'
  const SHARE_LABEL = 'Поделиться плейлистом'
  const EDIT_LABEL = 'Редактировать плейлист'
  const MENU_TARGET_TEXT = 'ONBOARDING_TARGET:playlist.menu'

  const renderLoaded = async (ctx: ReturnType<typeof createCtx>) => {
    dynamicSectionsAtom(ctx, [makeSection()])
    return renderScreen(ctx)
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockParams.playlist = PLAYLIST_ID
  })

  test('back island falls back to the listen route on the listen stack', async () => {
    mockPathname.mockReturnValue('/listen/playlist')
    mockCanGoBack.mockReturnValue(false)
    const ctx = createCtx()
    await renderLoaded(ctx)

    const back = await renderBackIsland(ctx)
    await fireEvent.press(back.getByLabelText(BACK_LABEL))

    expect(mockRouterReplace).toHaveBeenCalledWith('/listen')
  })

  test('back island falls back to the search route on the search stack', async () => {
    mockPathname.mockReturnValue('/search/playlist')
    mockCanGoBack.mockReturnValue(false)
    const ctx = createCtx()
    await renderLoaded(ctx)

    const back = await renderBackIsland(ctx)
    await fireEvent.press(back.getByLabelText(BACK_LABEL))

    expect(mockRouterReplace).toHaveBeenCalledWith('/search')
  })

  test('actions island exposes help, share and the playlist.menu target', async () => {
    const ctx = createCtx()
    await renderLoaded(ctx)

    const actions = await renderHeaderMenu(ctx)

    expect(actions.getByLabelText(HELP_LABEL)).toBeTruthy()
    expect(actions.getByRole('button', { name: SHARE_LABEL })).toBeTruthy()
    expect(actions.getByText(MENU_TARGET_TEXT)).toBeTruthy()
  })

  test('share island button opens the share modal', async () => {
    const ctx = createCtx()
    await renderLoaded(ctx)

    const actions = await renderHeaderMenu(ctx)
    await fireEvent.press(actions.getByRole('button', { name: SHARE_LABEL }))

    expect(mockOpenShareModal).toHaveBeenCalledTimes(1)
  })

  test('shows the edit pencil for a local non-favorites playlist', async () => {
    const ctx = createCtx()
    myPlaylistsAtom(ctx, [
      FAVORITES_PLAYLIST,
      { id: PLAYLIST_ID, sermonIds: [SERMON_1.id], sermons: [SERMON_1], title: PLAYLIST_TITLE },
    ])
    await renderLoaded(ctx)

    const actions = await renderHeaderMenu(ctx)

    expect(actions.getByLabelText(EDIT_LABEL)).toBeTruthy()
  })

  test('hides the edit pencil for a server playlist', async () => {
    const ctx = createCtx()
    await renderLoaded(ctx)

    const actions = await renderHeaderMenu(ctx)

    expect(actions.queryByLabelText(EDIT_LABEL)).toBeNull()
  })
})

describe('<PlaylistScreen> row-menu tour actions', () => {
  const OPEN_ROW_MENU_ACTION = 'open-playlist-row-menu'
  const PRESS_ROW_MENU_ADD_ACTION = 'press-row-menu-add'
  const ROW_MENU_OPEN_TEXT = 'row-menu-open'

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseIsLocalPlaylist.mockReturnValue(false)
    mockParams.playlist = PLAYLIST_ID
    delete mockParams.custom
  })

  const renderTracks = async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    return renderScreen(ctx)
  }

  const tourAction = (id: string) =>
    jest.mocked(useTourActionRegistrar).mock.calls.find(([actionId]) => actionId === id)?.[1]

  test('registers the row-menu actions and opens the first row menu', async () => {
    const { getByText } = await renderTracks()

    const open = tourAction(OPEN_ROW_MENU_ACTION)
    expect(open).toBeDefined()
    expect(screen.queryByText(ROW_MENU_OPEN_TEXT)).toBeNull()

    await act(async () => {
      open?.()
    })

    expect(getByText(ROW_MENU_OPEN_TEXT)).toBeTruthy()
  })

  test('pressing add closes the row menu and opens the modal for the first sermon', async () => {
    await renderTracks()

    const open = tourAction(OPEN_ROW_MENU_ACTION)
    const pressAdd = tourAction(PRESS_ROW_MENU_ADD_ACTION)
    expect(pressAdd).toBeDefined()

    await act(async () => {
      open?.()
    })
    expect(screen.getByText(ROW_MENU_OPEN_TEXT)).toBeTruthy()

    await act(async () => {
      pressAdd?.()
    })

    expect(mockOpenAddToPlaylist).toHaveBeenCalledWith(SERMON_1)
    expect(screen.queryByText(ROW_MENU_OPEN_TEXT)).toBeNull()
  })
})

describe('<PlaylistScreen> header menu integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockParams.playlist = PLAYLIST_ID
    delete mockParams.custom
    mockMeasureInWindow({ height: 44, width: 44, x: 300, y: 100 })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const openHeaderMenu = async (ctx: ReturnType<typeof createCtx>) => {
    const menu = await renderHeaderMenu(ctx)
    await fireEvent.press(menu.getByRole('button', { name: MENU_BUTTON_LABEL }))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0)
    })
    return menu
  }

  test('renders the header menu with cache options', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])

    await renderScreen(ctx)
    const menu = await openHeaderMenu(ctx)

    expect(menu.getByText(ADD_ALL_TO_OFFLINE_TEXT)).toBeTruthy()
    expect(menu.getByText(CLEAR_CACHE_TEXT)).toBeTruthy()
  })

  test('disables cache-all in the header menu when offline', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    isOnlineAtom(ctx, false)

    await renderScreen(ctx)
    const menu = await openHeaderMenu(ctx)

    await fireEvent.press(menu.getByText(ADD_ALL_TO_OFFLINE_TEXT))

    expect(menu.queryByText(CACHE_DIALOG_TITLE)).toBeNull()
  })

  test('cache-all confirm starts caching the playlist', async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [makeSection()])
    const { playlistOfflineService } = jest.requireMock('../lib/PlaylistOfflineService') as {
      playlistOfflineService: { addPlaylistToOffline: jest.Mock }
    }

    await renderScreen(ctx)
    const menu = await openHeaderMenu(ctx)

    await fireEvent.press(menu.getByText(ADD_ALL_TO_OFFLINE_TEXT))
    expect(menu.getByText(CACHE_DIALOG_TITLE)).toBeTruthy()

    await fireEvent.press(menu.getByText(ADD_ALL_TO_OFFLINE_CONFIRM_TEXT))

    expect(playlistOfflineService.addPlaylistToOffline).toHaveBeenCalledTimes(1)
    const [ctxArg, tracks, title] = playlistOfflineService.addPlaylistToOffline.mock.calls[0]
    expect(ctxArg).toBe(ctx)
    expect(tracks).toEqual([
      expect.objectContaining({
        audioUrl: SERMON_1.audioUrl,
        id: SERMON_1.id,
        title: SERMON_1.title,
      }),
      expect.objectContaining({
        audioUrl: SERMON_2.audioUrl,
        id: SERMON_2.id,
        title: SERMON_2.title,
      }),
    ])
    expect(title).toBe(PLAYLIST_TITLE)
  })
})

describe('<PlaylistScreen> remove-from-playlist flow', () => {
  const CUSTOM_PLAYLIST_ID = 'custom-abcdef0123456789'
  const REMOVE_MENU_TEXT = 'Удалить из плейлиста'
  const REMOVE_DIALOG_TITLE = 'Удалить из плейлиста?'
  const REMOVE_WARNING_MESSAGE = 'Проповедь будет удалена из этого плейлиста. Плеер будет закрыт.'
  const CHOOSER_TITLE = 'Где продолжить прослушивание?'
  const SKIP_TEXT = 'Закрыть плеер'
  const CANDIDATE_ID = 'other-pl'
  const CANDIDATE_TITLE = 'Другой плейлист'
  const CONFIRM_TEXT = 'Удалить'
  const CANCEL_TEXT = 'Отмена'
  const SUPPRESS_OPTION = { suppressPlayerReset: true }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseIsLocalPlaylist.mockReturnValue(true)
    mockParams.playlist = CUSTOM_PLAYLIST_ID
    delete mockParams.custom
  })

  const renderLocalPlaylist = async ({ withCandidate = false } = {}) => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [
      makeSection({ playlists: [{ ...PLAYLIST, id: CUSTOM_PLAYLIST_ID }] }),
    ])
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      ...(withCandidate
        ? [
            {
              id: CANDIDATE_ID,
              sermonIds: [SERMON_1.id],
              sermons: [SERMON_1],
              title: CANDIDATE_TITLE,
            },
          ]
        : []),
    ])
    const utils = await renderScreen(ctx)
    return { ...utils, ctx }
  }

  const getPlayerMock = () =>
    jest.requireMock('entities/player') as {
      currentAudioAtom: (ctx: unknown, value: AudioPlayerData | null) => unknown
      currentPlaylistAtom: (ctx: unknown, value: null | PlaylistData) => unknown
      resetPlaybackAction: jest.Mock
      usePlayNewSermon: jest.Mock
    }

  const confirmRemoval = async (
    getByText: (text: string) => Parameters<typeof fireEvent.press>[0],
  ) => {
    await waitFor(() => expect(getByText(REMOVE_DIALOG_TITLE)).toBeTruthy())
    await fireEvent.press(getByText(CONFIRM_TEXT))
  }

  test('removes the sermon after confirmation via togglePlaylistSermon', async () => {
    const { ctx, getAllByText, getByText, queryByText } = await renderLocalPlaylist()

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])
    await confirmRemoval(getByText)

    expect(mockTogglePlaylistSermon).toHaveBeenCalledWith(
      ctx,
      CUSTOM_PLAYLIST_ID,
      expect.objectContaining({ id: SERMON_1.id }),
      false,
      SUPPRESS_OPTION,
    )
    await waitFor(() => expect(queryByText(REMOVE_DIALOG_TITLE)).toBeNull())
  })

  test('closes the player when the playing sermon has nowhere else to continue', async () => {
    const { ctx, getAllByText, getByText, queryByText } = await renderLocalPlaylist()
    const { currentAudioAtom, currentPlaylistAtom, resetPlaybackAction } = getPlayerMock()
    await act(async () => {
      currentPlaylistAtom(ctx, { ...PLAYLIST, id: CUSTOM_PLAYLIST_ID })
      currentAudioAtom(ctx, toAudioPlayerData(SERMON_1))
    })
    await act(async () => {
      // The flat list batches its cell updates on a timer; settle it inside act.
      await jest.advanceTimersByTimeAsync(100)
    })

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])
    await waitFor(() => expect(getByText(REMOVE_DIALOG_TITLE)).toBeTruthy())
    expect(getByText(REMOVE_WARNING_MESSAGE)).toBeTruthy()

    await fireEvent.press(getByText(CONFIRM_TEXT))

    expect(mockTogglePlaylistSermon).toHaveBeenCalledWith(
      ctx,
      CUSTOM_PLAYLIST_ID,
      expect.objectContaining({ id: SERMON_1.id }),
      false,
      SUPPRESS_OPTION,
    )
    // No candidates → the chooser is skipped and the player resets.
    expect(resetPlaybackAction).toHaveBeenCalledWith(ctx)
    await waitFor(() => expect(queryByText(REMOVE_DIALOG_TITLE)).toBeNull())
  })

  test('offers to continue in another playlist and keeps the player open on pick', async () => {
    const { ctx, getAllByText, getByText } = await renderLocalPlaylist({ withCandidate: true })
    const { currentAudioAtom, currentPlaylistAtom, resetPlaybackAction, usePlayNewSermon } =
      getPlayerMock()
    const playNewSermon = jest.fn()
    usePlayNewSermon.mockReturnValue(playNewSermon)
    await act(async () => {
      currentPlaylistAtom(ctx, { ...PLAYLIST, id: CUSTOM_PLAYLIST_ID })
      currentAudioAtom(ctx, toAudioPlayerData(SERMON_1))
    })
    await act(async () => {
      // The flat list batches its cell updates on a timer; settle it inside act.
      await jest.advanceTimersByTimeAsync(100)
    })

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])
    await confirmRemoval(getByText)

    expect(getByText(CHOOSER_TITLE)).toBeTruthy()
    expect(resetPlaybackAction).not.toHaveBeenCalled()

    await fireEvent.press(getByText(CANDIDATE_TITLE))

    expect(playNewSermon).toHaveBeenCalledWith({
      playlist: expect.objectContaining({ id: CANDIDATE_ID }),
      sermon: expect.objectContaining({ id: SERMON_1.id }),
    })
    expect(resetPlaybackAction).not.toHaveBeenCalled()
  })

  test('closing the chooser falls back to closing the player', async () => {
    const { ctx, getAllByText, getByText } = await renderLocalPlaylist({ withCandidate: true })
    const { currentAudioAtom, currentPlaylistAtom, resetPlaybackAction } = getPlayerMock()
    await act(async () => {
      currentPlaylistAtom(ctx, { ...PLAYLIST, id: CUSTOM_PLAYLIST_ID })
      currentAudioAtom(ctx, toAudioPlayerData(SERMON_1))
    })
    await act(async () => {
      // The flat list batches its cell updates on a timer; settle it inside act.
      await jest.advanceTimersByTimeAsync(100)
    })

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])
    await confirmRemoval(getByText)

    await fireEvent.press(getByText(SKIP_TEXT))

    expect(resetPlaybackAction).toHaveBeenCalledWith(ctx)
  })

  test('does not offer to continue when another playlist is current', async () => {
    const { ctx, getAllByText, getByText, queryByText } = await renderLocalPlaylist({
      withCandidate: true,
    })
    const { currentAudioAtom, currentPlaylistAtom, resetPlaybackAction } = getPlayerMock()
    await act(async () => {
      currentPlaylistAtom(ctx, { ...PLAYLIST, id: 'another-playlist' })
      currentAudioAtom(ctx, toAudioPlayerData(SERMON_1))
    })
    await act(async () => {
      // The flat list batches its cell updates on a timer; settle it inside act.
      await jest.advanceTimersByTimeAsync(100)
    })

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])
    await waitFor(() => expect(getByText(REMOVE_DIALOG_TITLE)).toBeTruthy())
    expect(queryByText(REMOVE_WARNING_MESSAGE)).toBeNull()

    await fireEvent.press(getByText(CONFIRM_TEXT))
    await act(async () => {
      // The flat list batches its cell updates on a timer; settle it inside act.
      await jest.advanceTimersByTimeAsync(100)
    })

    expect(mockTogglePlaylistSermon).toHaveBeenCalledTimes(1)
    expect(queryByText(CHOOSER_TITLE)).toBeNull()
    expect(resetPlaybackAction).not.toHaveBeenCalled()
  })

  test('does not remove the sermon when the confirmation is cancelled', async () => {
    const { getAllByText, getByText, queryByText } = await renderLocalPlaylist()

    await fireEvent.press(getAllByText(REMOVE_MENU_TEXT)[0])

    await waitFor(() => expect(getByText(REMOVE_DIALOG_TITLE)).toBeTruthy())

    await fireEvent.press(getByText(CANCEL_TEXT))

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
    await waitFor(() => expect(queryByText(REMOVE_DIALOG_TITLE)).toBeNull())
  })
})

describe('<PlaylistScreen> in-playlist search', () => {
  const NOTHING_FOUND_TEXT = 'Ничего не найдено'
  const SEARCH_LABEL = 'Поиск в плейлисте'
  const SERMON_1_ARTIST = 'Иоанн Златоуст'
  const SERMON_2_ARTIST = 'Апостол Пётр'

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseIsLocalPlaylist.mockReturnValue(false)
    mockParams.playlist = PLAYLIST_ID
  })

  const renderSearchable = async () => {
    const ctx = createCtx()
    dynamicSectionsAtom(ctx, [
      makeSection({
        playlists: [
          {
            ...PLAYLIST,
            sermons: [
              { ...SERMON_1, artist: SERMON_1_ARTIST },
              { ...SERMON_2, artist: SERMON_2_ARTIST },
            ],
          },
        ],
      }),
    ])
    const utils = await renderScreen(ctx)
    return { ...utils, ctx }
  }

  // The 400ms debounce timer and the atom subscription settle outside the
  // fireEvent act boundary, so each interaction flushes a quiet period in act.
  const DEBOUNCE_SETTLE_MS = 500
  const settleDebounce = async () => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(DEBOUNCE_SETTLE_MS)
    })
  }

  test('filters the list by artist without leaving the screen', async () => {
    const { getByLabelText, getByText, queryByText } = await renderSearchable()

    // The pill is scroll-driven and hidden in this environment; drive its field
    // directly (a11y hides the hidden layer by design).
    const field = getByLabelText(SEARCH_LABEL, { includeHiddenElements: true })
    await fireEvent.changeText(field, 'пётр')
    await settleDebounce()

    expect(queryByText(SERMON_1.title)).toBeNull()
    expect(getByText(SERMON_2.title)).toBeTruthy()
  })

  test('reports «Ничего не найдено» when the filter matches nothing', async () => {
    const { getByLabelText, getByText } = await renderSearchable()
    const field = getByLabelText(SEARCH_LABEL, { includeHiddenElements: true })

    await fireEvent.changeText(field, 'покаяние')
    await settleDebounce()

    expect(getByText(NOTHING_FOUND_TEXT)).toBeTruthy()
  })

  test('clearing the query restores the full list', async () => {
    const { ctx, getByLabelText, getByText, queryByText } = await renderSearchable()
    const field = getByLabelText(SEARCH_LABEL, { includeHiddenElements: true })

    await fireEvent.changeText(field, 'пётр')
    await settleDebounce()
    expect(queryByText(SERMON_1.title)).toBeNull()

    // The ✕ lives inside the hidden (pointerEvents="none") layer here; the pill
    // test covers the button itself, so drive its output atom directly.
    await act(async () => {
      playlistSearchQueryAtom(ctx, '')
    })
    await settleDebounce()

    expect(getByText(SERMON_1.title)).toBeTruthy()
    expect(getByText(SERMON_2.title)).toBeTruthy()
  })
})

describe('<PlaylistScreen> custom share link and reload', () => {
  const CUSTOM_TITLE = 'Импортированный плейлист'
  const CUSTOM_ID = 'custom-abcdef0123456789'

  beforeEach(() => {
    jest.clearAllMocks()
    delete mockParams.custom
    delete mockParams.sermons
    delete mockParams.title
  })

  test('imports a custom link, renders it, and never rewrites the route', async () => {
    mockParams.playlist = undefined
    mockParams.custom = ''
    mockParams.sermons = SERMON_1.id
    mockParams.title = CUSTOM_TITLE

    const { findByText } = await renderScreen()

    expect(await findByText(CUSTOM_TITLE)).toBeTruthy()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  test('renders a stored custom playlist on reload without not-found', async () => {
    mockParams.playlist = CUSTOM_ID
    const ctx = createCtx()
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      { id: CUSTOM_ID, sermonIds: [SERMON_1.id], sermons: [SERMON_1], title: CUSTOM_TITLE },
    ])

    const { findByText, queryByText } = await renderScreen(ctx)

    expect(await findByText(CUSTOM_TITLE)).toBeTruthy()
    expect(queryByText(NOT_FOUND_TEXT)).toBeNull()
    expect(mockReplace).not.toHaveBeenCalled()
  })
})
