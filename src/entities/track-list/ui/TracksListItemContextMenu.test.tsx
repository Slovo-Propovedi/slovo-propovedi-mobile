import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Dimensions, StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { type TrackCacheVisualState } from './trackCacheState'
import { TracksListItemContextMenu } from './TracksListItemContextMenu'
import { type MenuActionItem } from './types'

const PLAYLIST_REMOVE_ICON = 'playlist-remove'
const CACHE_ADD_TARGET_ID = 'row.cache-add'
const CACHE_REMOVE_TARGET_ID = 'row.cache-remove'
const FAVORITE_TARGET_ID = 'row.favorite'

const ADD_TO_PLAYLIST_ROW_TEXT = 'Добавить в плейлист'
const ADD_TILE_LABEL = 'До\u00ADба\u00ADвить'
const ADD_TO_OFFLINE_ROW_TEXT = 'Добавить в офлайн'
const REMOVE_CACHE_ROW_TEXT = 'Удалить из офлайн'
const STOP_CACHING_TEXT = 'Остановить добавление в офлайн'
const REMOVE_FROM_QUEUE_TEXT = 'Убрать из очереди'
const FAVORITE_TILE_LABEL = 'Из\u00ADбран\u00ADное'
const SHARE_TILE_LABEL = 'По\u00ADде\u00ADлить\u00ADся'
const OFFLINE_ADD_TILE_LABEL = 'В офлайн'
const OFFLINE_REMOVE_TILE_LABEL = 'Из офлайна'
const SHARE_ACTION_TEXT = 'Поделиться проповедью'
const COPY_TEXT = 'Копировать ссылку'
const MODAL_BACKDROP_TEST_ID = 'modal-backdrop'
const SHARE_ICON = 'share-outline' as const

const SHARE_SERMON = { artist: 'Автор', artwork: null, id: 'sermon-1', title: 'Проповедь' }
const DETAILS_SERMON = {
  artist: 'Иоанн',
  artwork: null,
  book: 'Бытие',
  chapter: 1,
  description: 'Описание проповеди',
  durationSeconds: 1800,
  id: 'sermon-1',
  title: 'Проповедь',
  verse: 5,
}
const DETAILS_ACTION_TEXT = 'Подробнее'
const DIVIDER_TEST_ID = 'menu-group-divider'
const DETAILS_MODAL_TITLE = 'Подробнее о проповеди „Проповедь“'

const mockIoniconsSpy = jest.fn()
const mockMaterialCommunityIconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    Ionicons: (props: { name: string }) => {
      mockIoniconsSpy(props)
      return <Text>{props.name}</Text>
    },
    MaterialCommunityIcons: (props: { name: string }) => {
      mockMaterialCommunityIconsSpy(props)
      return <Text>{props.name}</Text>
    },
  }
})

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')
  return {
    ...actual,
    useTheme: jest.fn(() => ({ currentTheme: actual.DarkTheme })),
  }
})

jest.mock('react-native-qrcode-svg', () => {
  const { View } = jest.requireActual('react-native')
  return { __esModule: true, default: () => <View /> }
})

const baseProps = {
  anchor: { height: 0, width: 0, x: 0, y: 0 },
  isCached: false,
  isMenuOpen: true,
  isSermonCachingEnabled: true,
  onClose: jest.fn(),
  onToggleCache: jest.fn(),
  visualState: 'cloud' as TrackCacheVisualState,
}

const measureMenu = async (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]
  await act(async () => {
    fireEvent(layoutView, 'layout', {
      nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } },
    })
  })
}

const getMenuStyle = (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]

  return StyleSheet.flatten(layoutView.props.style)
}

const favoriteAction = (onPress = jest.fn(), onboardingTargetId?: string): MenuActionItem => ({
  icon: 'heart-outline',
  onboardingTargetId,
  onPress,
  primaryLabel: 'Избранное',
  text: 'Добавить в избранное',
})

const addToPlaylistAction = (onPress = jest.fn(), onboardingTargetId?: string): MenuActionItem => ({
  icon: 'add-circle',
  onboardingTargetId,
  onPress,
  primaryLabel: 'Добавить',
  section: 'playlist',
  text: ADD_TO_PLAYLIST_ROW_TEXT,
})

describe('<TracksListItemContextMenu>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders no menu items when isMenuOpen is false', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} isMenuOpen={false} />)

    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
    expect(screen.queryByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeNull()
  })

  test('shifts the menu left by the trigger dots glyph inset', async () => {
    const anchor = { height: 44, width: 44, x: 300, y: 100 }
    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} anchor={anchor} anchorContentInset={16} />,
    )

    await measureMenu(container)

    // Window right - anchor right + glyph inset - grid padding (16).
    const expectedRight = Dimensions.get('window').width - anchor.x - anchor.width + 16 - 16
    expect(getMenuStyle(container)).toMatchObject({ right: expectedRight })
  })

  test('renders the offline add row when visualState is cloud', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} visualState='cloud' />)

    expect(screen.getByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeTruthy()
    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'cloud-download' }),
    )
  })

  test('renders the offline remove row when visualState is cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={true} visualState='cached' />,
    )

    expect(screen.getByText(REMOVE_CACHE_ROW_TEXT)).toBeTruthy()
    expect(screen.queryByText(OFFLINE_REMOVE_TILE_LABEL)).toBeNull()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'cloud-offline-outline' }),
    )
  })

  test('keeps the stop-caching action as a row when visualState is downloading', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} visualState='downloading' />,
    )

    expect(screen.getByText(STOP_CACHING_TEXT)).toBeTruthy()
    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
  })

  test('keeps the queue removal action as a row when visualState is queued', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} visualState='queued' />)

    expect(screen.getByText(REMOVE_FROM_QUEUE_TEXT)).toBeTruthy()
    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
  })

  test('renders the offline add row when playing and not cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={false} visualState='playing' />,
    )

    expect(screen.getByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeTruthy()
  })

  test('renders the offline remove row when playing and cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={true} visualState='playing' />,
    )

    expect(screen.getByText(REMOVE_CACHE_ROW_TEXT)).toBeTruthy()
  })

  test('pressing the offline row calls onToggleCache and closes the menu', async () => {
    const { container } = await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    await measureMenu(container)

    fireEvent.press(screen.getByText(ADD_TO_OFFLINE_ROW_TEXT))

    expect(baseProps.onToggleCache).toHaveBeenCalledTimes(1)
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
  })

  test('renders menuActions rows in addition to the cache row', async () => {
    const customActions: MenuActionItem[] = [
      { onPress: jest.fn(), text: 'Custom Action 1' },
      { onPress: jest.fn(), text: 'Custom Action 2' },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getByText('Custom Action 1')).toBeTruthy()
    expect(screen.getByText('Custom Action 2')).toBeTruthy()
    expect(screen.getByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeTruthy()
  })

  test('keeps a leading action without a primary label as the first row', async () => {
    const leadingActions: MenuActionItem[] = [{ onPress: jest.fn(), text: 'В избранное' }]
    const customActions: MenuActionItem[] = [{ onPress: jest.fn(), text: 'Custom Action' }]
    const renderMenuItem = jest.fn<ReactElement, [ReactElement, { text: string }]>(row => row)

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={customActions}
        renderMenuItem={renderMenuItem}
        leadingMenuActions={leadingActions}
      />,
    )

    await measureMenu(container)

    expect(renderMenuItem.mock.calls.map(([, item]) => item.text)).toEqual([
      'В избранное',
      'Custom Action',
      ADD_TO_OFFLINE_ROW_TEXT,
    ])
  })

  test('promotes a leading action with a primary label into the tile grid', async () => {
    const favoriteOnPress = jest.fn()
    const renderPrimaryAction = jest.fn((tile: ReactElement) => tile)

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        renderPrimaryAction={renderPrimaryAction}
        leadingMenuActions={[favoriteAction(favoriteOnPress, FAVORITE_TARGET_ID)]}
      />,
    )

    await measureMenu(container)

    expect(screen.getByText(FAVORITE_TILE_LABEL)).toBeTruthy()
    expect(screen.queryByText('Добавить в избранное')).toBeNull()
    expect(renderPrimaryAction).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        label: FAVORITE_TILE_LABEL,
        onboardingTargetId: FAVORITE_TARGET_ID,
      }),
    )

    fireEvent.press(screen.getByText(FAVORITE_TILE_LABEL))

    expect(favoriteOnPress).toHaveBeenCalledTimes(1)
  })

  test('orders the primary tiles add-to-playlist, favorite, share', async () => {
    const renderPrimaryAction = jest.fn((tile: ReactElement, _action: { label: string }) => tile)

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        shareSermon={SHARE_SERMON}
        menuActions={[addToPlaylistAction()]}
        leadingMenuActions={[favoriteAction()]}
        renderPrimaryAction={renderPrimaryAction}
      />,
    )

    expect(renderPrimaryAction.mock.calls.map(([, action]) => action.label)).toEqual([
      ADD_TILE_LABEL,
      FAVORITE_TILE_LABEL,
      SHARE_TILE_LABEL,
    ])
    expect(screen.queryByText(ADD_TO_PLAYLIST_ROW_TEXT)).toBeNull()
  })

  test('promotes the add-to-playlist action into the tile grid with its onboarding target', async () => {
    const addOnPress = jest.fn()
    const renderPrimaryAction = jest.fn((tile: ReactElement) => tile)

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        renderPrimaryAction={renderPrimaryAction}
        menuActions={[addToPlaylistAction(addOnPress, 'row.add-to-playlist')]}
      />,
    )

    await measureMenu(container)

    expect(screen.getByText(ADD_TILE_LABEL)).toBeTruthy()
    expect(screen.queryByText(ADD_TO_PLAYLIST_ROW_TEXT)).toBeNull()
    expect(renderPrimaryAction).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        label: ADD_TILE_LABEL,
        onboardingTargetId: 'row.add-to-playlist',
      }),
    )

    fireEvent.press(screen.getByText(ADD_TILE_LABEL))

    expect(addOnPress).toHaveBeenCalledTimes(1)
  })

  test('renders a divider below the grid and between section rows', async () => {
    const customActions: MenuActionItem[] = [
      { onPress: jest.fn(), section: 'playlist', text: 'Playlist Action' },
      { onPress: jest.fn(), section: 'history', text: 'History Action' },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('renders a divider between rows of the same section too', async () => {
    const customActions: MenuActionItem[] = [
      { onPress: jest.fn(), section: 'history', text: 'First History' },
      { onPress: jest.fn(), section: 'history', text: 'Second History' },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('renders the item subtitle under the row text', async () => {
    const customActions: MenuActionItem[] = [
      { onPress: jest.fn(), subtitle: 'Проповедь в плейлисте', text: 'Перейти к альбому' },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getByText('Перейти к альбому')).toBeTruthy()
    expect(screen.getByText('Проповедь в плейлисте')).toBeTruthy()
  })

  test('pressing menuActions item calls its onPress and onClose', async () => {
    const customOnPress = jest.fn()
    const customActions: MenuActionItem[] = [{ onPress: customOnPress, text: SHARE_ACTION_TEXT }]

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    await measureMenu(container)

    fireEvent.press(screen.getByText(SHARE_ACTION_TEXT))

    expect(customOnPress).toHaveBeenCalledTimes(1)
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
  })

  test('renders icon in menuActions when icon is provided', async () => {
    const customActions: MenuActionItem[] = [
      { icon: SHARE_ICON, onPress: jest.fn(), text: SHARE_ACTION_TEXT },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getByText(SHARE_ACTION_TEXT)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: SHARE_ICON }))
  })

  test('renders a MaterialCommunityIcons glyph when the menuAction sets iconFamily', async () => {
    const customActions: MenuActionItem[] = [
      {
        icon: PLAYLIST_REMOVE_ICON,
        iconFamily: 'material-community' as const,
        onPress: jest.fn(),
        text: 'Удалить из плейлиста',
      },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getByText('Удалить из плейлиста')).toBeTruthy()
    expect(mockMaterialCommunityIconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: PLAYLIST_REMOVE_ICON }),
    )
    expect(mockIoniconsSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: PLAYLIST_REMOVE_ICON }),
    )
  })

  test('renders the cache item when menuActions is absent', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    expect(screen.getByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeTruthy()
  })

  test('wraps every dropdown row through renderMenuItem with its own item', async () => {
    const menuActions: MenuActionItem[] = [
      { onboardingTargetId: 'row.target', onPress: jest.fn(), text: SHARE_ACTION_TEXT },
    ]
    const renderMenuItem = jest.fn((row: ReactElement) => row)

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={menuActions}
        visualState='downloading'
        renderMenuItem={renderMenuItem}
      />,
    )

    await measureMenu(container)

    expect(renderMenuItem).toHaveBeenCalledTimes(2)
    expect(renderMenuItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ onboardingTargetId: 'row.target', text: SHARE_ACTION_TEXT }),
    )
  })

  test('wraps the cache row with the add target id while the row is not cached', async () => {
    const renderMenuItem = jest.fn((row: ReactElement) => row)

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        isCached={false}
        visualState='cloud'
        renderMenuItem={renderMenuItem}
        cacheActionOnboardingTargetIds={{
          add: CACHE_ADD_TARGET_ID,
          remove: CACHE_REMOVE_TARGET_ID,
        }}
      />,
    )

    expect(renderMenuItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        onboardingTargetId: CACHE_ADD_TARGET_ID,
        text: ADD_TO_OFFLINE_ROW_TEXT,
      }),
    )
  })

  test('wraps the cache row with the remove target id while the row is cached', async () => {
    const renderMenuItem = jest.fn((row: ReactElement) => row)

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        isCached={true}
        visualState='cached'
        renderMenuItem={renderMenuItem}
        cacheActionOnboardingTargetIds={{
          add: CACHE_ADD_TARGET_ID,
          remove: CACHE_REMOVE_TARGET_ID,
        }}
      />,
    )

    expect(renderMenuItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        onboardingTargetId: CACHE_REMOVE_TARGET_ID,
        text: REMOVE_CACHE_ROW_TEXT,
      }),
    )
  })

  test('wraps the cache row with the add target id while that action stays a row', async () => {
    const renderMenuItem = jest.fn((row: ReactElement) => row)

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        isCached={false}
        visualState='downloading'
        renderMenuItem={renderMenuItem}
        cacheActionOnboardingTargetIds={{
          add: CACHE_ADD_TARGET_ID,
          remove: CACHE_REMOVE_TARGET_ID,
        }}
      />,
    )

    expect(renderMenuItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        onboardingTargetId: CACHE_ADD_TARGET_ID,
        text: STOP_CACHING_TEXT,
      }),
    )
  })

  test('disables the cache row when isCacheDisabled is true', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} isCacheDisabled={true} />)

    const cacheButton = screen.getByRole('button')
    expect(cacheButton).toBeDisabled()
    expect(cacheButton.props.onPress).toBeUndefined()
    expect(cacheButton.props.style).toEqual(expect.arrayContaining([{ opacity: 0.5 }]))
  })

  test('omits the cache action when sermon caching is disabled', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isSermonCachingEnabled={false} />,
    )

    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
    expect(screen.queryByText(ADD_TO_OFFLINE_ROW_TEXT)).toBeNull()
  })

  test('keeps custom menuActions when sermon caching is disabled', async () => {
    const customActions: MenuActionItem[] = [{ onPress: jest.fn(), text: SHARE_ACTION_TEXT }]

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={customActions}
        isSermonCachingEnabled={false}
      />,
    )

    expect(screen.getByText(SHARE_ACTION_TEXT)).toBeTruthy()
    expect(screen.queryByText(OFFLINE_ADD_TILE_LABEL)).toBeNull()
  })

  test('omits the share tile when no sermon snapshot is provided', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    expect(screen.queryByText(SHARE_TILE_LABEL)).toBeNull()
  })

  test('renders the share tile with the share icon when a sermon snapshot is provided', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={SHARE_SERMON} />,
    )

    expect(screen.getByText(SHARE_TILE_LABEL)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: SHARE_ICON }))
  })

  test('renders «Подробнее» as the last row, after every other group', async () => {
    const menuActions: MenuActionItem[] = [
      { onPress: jest.fn(), section: 'history', text: 'Пометить прослушанной' },
    ]
    const renderMenuItem = jest.fn<ReactElement, [ReactElement, MenuActionItem]>(row => row)

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={menuActions}
        shareSermon={DETAILS_SERMON}
        renderMenuItem={renderMenuItem}
      />,
    )

    expect(renderMenuItem.mock.calls.map(([, item]) => item.text)).toEqual([
      'Пометить прослушанной',
      ADD_TO_OFFLINE_ROW_TEXT,
      DETAILS_ACTION_TEXT,
    ])
  })

  test('renders the details row with the information icon and a divider before it', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={DETAILS_SERMON} />,
    )

    expect(screen.getByText(DETAILS_ACTION_TEXT)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'information-circle-outline' }),
    )
    // Grid divider + one divider between the cache row and the details row.
    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(2)
  })

  test('opens the details modal with the sermon info and closes the menu', async () => {
    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={DETAILS_SERMON} />,
    )

    await measureMenu(container)
    fireEvent.press(screen.getByText(DETAILS_ACTION_TEXT))

    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText(DETAILS_MODAL_TITLE)).toBeTruthy())
    expect(screen.getByText('Описание проповеди')).toBeTruthy()
    expect(screen.getByText('Иоанн')).toBeTruthy()
    expect(screen.queryByText('Писание')).toBeNull()
    expect(screen.queryByText('Бытие 1:5')).toBeNull()
    expect(screen.queryByText('Длительность')).toBeNull()
    expect(screen.queryByText('30 минут')).toBeNull()
  })

  test('omits the details row when the row has no sermon snapshot', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    expect(screen.queryByText(DETAILS_ACTION_TEXT)).toBeNull()
  })

  test('pressing the share tile closes the menu and opens the share modal', async () => {
    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={SHARE_SERMON} />,
    )

    await measureMenu(container)

    fireEvent.press(screen.getByText(SHARE_TILE_LABEL))

    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText(COPY_TEXT)).toBeTruthy())

    fireEvent.press(screen.getByTestId(MODAL_BACKDROP_TEST_ID))

    await waitFor(() => expect(screen.queryByText(COPY_TEXT)).toBeNull())
  })
})
