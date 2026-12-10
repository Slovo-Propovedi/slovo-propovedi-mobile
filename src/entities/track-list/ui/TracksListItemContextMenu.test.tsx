import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { type TestInstance } from 'test-renderer'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { type TrackCacheVisualState } from './trackCacheState'
import { TracksListItemContextMenu } from './TracksListItemContextMenu'
import { type MenuActionItem } from './types'

const PLAYLIST_REMOVE_ICON = 'playlist-remove'
const CACHE_ADD_TARGET_ID = 'row.cache-add'
const CACHE_REMOVE_TARGET_ID = 'row.cache-remove'

const ADD_TO_OFFLINE_TEXT = 'Добавить в офлайн'
const REMOVE_CACHE_TEXT = 'Удалить из офлайн'
const STOP_CACHING_TEXT = 'Остановить добавление в офлайн'
const REMOVE_FROM_QUEUE_TEXT = 'Убрать из очереди'
const SHARE_TEXT = 'Поделиться проповедью'
const COPY_TEXT = 'Копировать ссылку'
const MODAL_BACKDROP_TEST_ID = 'modal-backdrop'
const SHARE_ACTION_TEXT = 'Share'
const SHARE_ICON = 'share-outline' as const

const SHARE_SERMON = { id: 'sermon-1', title: 'Проповедь' }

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

describe('<TracksListItemContextMenu>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders no menu items when isMenuOpen is false', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} isMenuOpen={false} />)

    expect(screen.queryByText(ADD_TO_OFFLINE_TEXT)).toBeNull()
  })

  test('renders add to offline text when visualState is cloud', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} visualState='cloud' />)

    expect(screen.getByText(ADD_TO_OFFLINE_TEXT)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'cloud-download' }),
    )
  })

  test('renders remove cache text when visualState is cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={true} visualState='cached' />,
    )

    expect(screen.getByText(REMOVE_CACHE_TEXT)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'cloud-offline-outline' }),
    )
  })

  test('renders stop caching text when visualState is downloading', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} visualState='downloading' />,
    )

    expect(screen.getByText(STOP_CACHING_TEXT)).toBeTruthy()
  })

  test('renders remove from queue text when visualState is queued', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} visualState='queued' />)

    expect(screen.getByText(REMOVE_FROM_QUEUE_TEXT)).toBeTruthy()
  })

  test('renders add to offline text when playing and not cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={false} visualState='playing' />,
    )

    expect(screen.getByText(ADD_TO_OFFLINE_TEXT)).toBeTruthy()
  })

  test('renders remove cache text when playing and cached', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isCached={true} visualState='playing' />,
    )

    expect(screen.getByText(REMOVE_CACHE_TEXT)).toBeTruthy()
  })

  test('pressing cache toggle button calls onToggleCache', async () => {
    const { container } = await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    await measureMenu(container)

    fireEvent.press(screen.getByRole('button'))

    expect(baseProps.onToggleCache).toHaveBeenCalledTimes(1)
  })

  test('renders menuActions items in addition to cache item', async () => {
    const customActions = [
      { onPress: jest.fn(), text: 'Custom Action 1' },
      { onPress: jest.fn(), text: 'Custom Action 2' },
    ]

    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    expect(screen.getByText('Custom Action 1')).toBeTruthy()
    expect(screen.getByText('Custom Action 2')).toBeTruthy()
    expect(screen.getByText(ADD_TO_OFFLINE_TEXT)).toBeTruthy()
  })

  test('renders leading menu actions before the cache and custom items', async () => {
    const leadingActions = [{ onPress: jest.fn(), text: 'В избранное' }]
    const customActions = [{ onPress: jest.fn(), text: 'Custom Action' }]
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
      ADD_TO_OFFLINE_TEXT,
      'Custom Action',
    ])
  })

  test('pressing menuActions item calls its onPress and onClose', async () => {
    const customOnPress = jest.fn()
    const customActions = [{ onPress: customOnPress, text: SHARE_ACTION_TEXT }]

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} menuActions={customActions} />,
    )

    await measureMenu(container)

    fireEvent.press(screen.getByText(SHARE_ACTION_TEXT))

    expect(customOnPress).toHaveBeenCalledTimes(1)
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
  })

  test('renders icon in menuActions when icon is provided', async () => {
    const customActions = [{ icon: SHARE_ICON, onPress: jest.fn(), text: SHARE_ACTION_TEXT }]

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

  test('renders cache item when menuActions is absent', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    expect(screen.getByText(ADD_TO_OFFLINE_TEXT)).toBeTruthy()
  })

  test('wraps every dropdown row through renderMenuItem with its own item', async () => {
    const menuActions = [
      { onboardingTargetId: 'row.target', onPress: jest.fn(), text: SHARE_ACTION_TEXT },
    ]
    const renderMenuItem = jest.fn((row: ReactElement) => row)

    const { container } = await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={menuActions}
        renderMenuItem={renderMenuItem}
      />,
    )

    await measureMenu(container)

    // The cache action plus the custom one: each row reaches the wrapper with its
    // own item, and the custom item carries its onboarding target id as plain data.
    expect(renderMenuItem).toHaveBeenCalledTimes(2)
    expect(renderMenuItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ onboardingTargetId: 'row.target', text: SHARE_ACTION_TEXT }),
    )
  })

  test('wraps the cache item with the add target id while the row is not cached', async () => {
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
        text: ADD_TO_OFFLINE_TEXT,
      }),
    )
  })

  test('wraps the cache item with the remove target id while the row is cached', async () => {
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
        text: REMOVE_CACHE_TEXT,
      }),
    )
  })

  test('disables cache item when isCacheDisabled is true', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} isCacheDisabled={true} />)

    const cacheButton = screen.getByRole('button')
    expect(cacheButton).toBeDisabled()
    expect(cacheButton.props.onPress).toBeUndefined()
    expect(cacheButton.props.style).toEqual(expect.arrayContaining([{ opacity: 0.5 }]))
  })

  test('omits the cache item when sermon caching is disabled', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} isSermonCachingEnabled={false} />,
    )

    expect(screen.queryByText(ADD_TO_OFFLINE_TEXT)).toBeNull()
  })

  test('keeps custom menuActions when sermon caching is disabled', async () => {
    const customActions = [{ onPress: jest.fn(), text: SHARE_ACTION_TEXT }]

    await renderWithProviders(
      <TracksListItemContextMenu
        {...baseProps}
        menuActions={customActions}
        isSermonCachingEnabled={false}
      />,
    )

    expect(screen.getByText(SHARE_ACTION_TEXT)).toBeTruthy()
    expect(screen.queryByText(ADD_TO_OFFLINE_TEXT)).toBeNull()
  })

  test('omits the share item when no sermon snapshot is provided', async () => {
    await renderWithProviders(<TracksListItemContextMenu {...baseProps} />)

    expect(screen.queryByText(SHARE_TEXT)).toBeNull()
  })

  test('appends the share item when a sermon snapshot is provided', async () => {
    await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={SHARE_SERMON} />,
    )

    expect(screen.getByText(SHARE_TEXT)).toBeTruthy()
    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: SHARE_ICON }))
  })

  test('pressing the share item closes the menu and opens the share modal', async () => {
    const { container } = await renderWithProviders(
      <TracksListItemContextMenu {...baseProps} shareSermon={SHARE_SERMON} />,
    )

    await measureMenu(container)

    fireEvent.press(screen.getByText(SHARE_TEXT))

    expect(baseProps.onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText(COPY_TEXT)).toBeTruthy())

    fireEvent.press(screen.getByTestId(MODAL_BACKDROP_TEST_ID))

    await waitFor(() => expect(screen.queryByText(COPY_TEXT)).toBeNull())
  })
})
