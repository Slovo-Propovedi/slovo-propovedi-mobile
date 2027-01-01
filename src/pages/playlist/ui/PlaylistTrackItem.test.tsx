import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { PlaylistRowFocusContext } from './playlistRowFocusContext'
import { PlaylistTrackItem } from './PlaylistTrackItem'

const mockFavoriteState = {
  isFavorite: false,
  toggleFavorite: jest.fn(),
}

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockFavoriteState,
}))

jest.mock('entities/offline-cache', () => ({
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
}))

let mockLeadingMenuActions: Array<{ primaryLabel?: string; text: string }> | undefined
let mockRenderPrimaryAction: ((tile: ReactElement, action: unknown) => ReactElement) | undefined

jest.mock('entities/track-list', () => {
  const { Pressable, Text, View } = jest.requireActual('react-native')
  return {
    TracksListItem: (props: {
      backgroundColor?: string
      leadingMenuActions?: Array<{ onPress: () => void; primaryLabel?: string; text: string }>
      listFocus?: unknown
      menuActions?: Array<{ text: string }>
      menuKeyPriority?: number
      progress?: number
      renderPrimaryAction?: (tile: ReactElement, action: unknown) => ReactElement
      textColor?: string
      title: string
    }) => {
      mockLeadingMenuActions = props.leadingMenuActions
      mockRenderPrimaryAction = props.renderPrimaryAction
      return (
        <View testID='tracks-list-item'>
          <Text>{props.title}</Text>
          <Text>{`textColor:${props.textColor ?? 'none'}`}</Text>
          <Text>{`backgroundColor:${props.backgroundColor ?? 'none'}`}</Text>
          <Text>{`listFocus:${props.listFocus === undefined ? 'off' : 'on'}`}</Text>
          <Text>{`menuKeyPriority:${props.menuKeyPriority ?? 'default'}`}</Text>
          {props.leadingMenuActions?.map(action => (
            <Pressable key={action.text} onPress={action.onPress}>
              <Text>{action.text}</Text>
            </Pressable>
          ))}
          {props.menuActions?.map(action => (
            <Text key={action.text}>{action.text}</Text>
          ))}
          {props.progress != null && props.progress > 0 && (
            <View
              testID='progress-bar'
              accessibilityLabel={`${Math.round(props.progress * 100)}% progress`}
            />
          )}
        </View>
      )
    },
  }
})

const PROGRESS_BAR_TEST_ID = 'progress-bar'
const SERMON_ID = 'sermon-1'
const TEST_TITLE = 'Test Sermon'
const MARK_ACTION_TEXT = 'Пометить прослушанной'
const ADD_TO_FAVORITES_TEXT = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_TEXT = 'Удалить из избранного'

const SERMON = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/1.mp3',
  id: SERMON_ID,
  title: TEST_TITLE,
}

const defaultProps = {
  artwork: '',
  id: SERMON_ID,
  index: 0,
  isPlaying: false,
  onPress: jest.fn(),
  title: TEST_TITLE,
}

const renderItem = (props?: Partial<React.ComponentProps<typeof PlaylistTrackItem>>) =>
  renderWithProviders(<PlaylistTrackItem {...defaultProps} {...props} />)

describe('<PlaylistTrackItem>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFavoriteState.isFavorite = false
  })

  test('forwards the palette text color to the row', async () => {
    await renderItem({ textColor: '#ffffff' })

    expect(screen.getByText('textColor:#ffffff')).toBeTruthy()
  })

  test('forwards the palette background color to the row', async () => {
    await renderItem({ backgroundColor: '#123456', textColor: '#ffffff' })

    expect(screen.getByText('backgroundColor:#123456')).toBeTruthy()
  })

  test('keeps the row ungated outside a focused list', async () => {
    await renderItem()

    expect(screen.getByText('listFocus:off')).toBeTruthy()
  })

  test('drops the page row below the expanded player fallback in the MENU hierarchy', async () => {
    await renderItem()

    expect(screen.getByText('menuKeyPriority:-0.75')).toBeTruthy()
  })

  test('forwards the gate of the surrounding focused list', async () => {
    await renderWithProviders(
      <PlaylistRowFocusContext.Provider value={() => ({ highlighted: true, tabIndex: 0 })}>
        <PlaylistTrackItem {...defaultProps} />
      </PlaylistRowFocusContext.Provider>,
    )

    expect(screen.getByText('listFocus:on')).toBeTruthy()
  })

  test('renders TracksListItem with storedProgress when no live progress', async () => {
    await renderItem({ storedProgress: 0.5 })

    expect(screen.getByTestId(PROGRESS_BAR_TEST_ID)).toBeTruthy()
    expect(screen.getByLabelText('50% progress')).toBeTruthy()
  })

  test('does not render progress bar when no progress is available', async () => {
    await renderItem()

    expect(screen.queryByTestId(PROGRESS_BAR_TEST_ID)).toBeNull()
  })

  test('does not render progress bar when storedProgress is 0', async () => {
    await renderItem({ storedProgress: 0 })

    expect(screen.queryByTestId(PROGRESS_BAR_TEST_ID)).toBeNull()
  })

  test('builds menuActions once per stable builder', async () => {
    const menuActions = [
      { icon: 'checkmark-done' as const, onPress: jest.fn(), text: MARK_ACTION_TEXT },
    ]
    const buildMenuActions = jest.fn(() => menuActions)
    const element = (builder: typeof buildMenuActions) => (
      <PlaylistTrackItem {...defaultProps} buildMenuActions={builder} />
    )

    const { rerender } = await renderWithProviders(element(buildMenuActions))

    expect(screen.getByText(MARK_ACTION_TEXT)).toBeTruthy()
    expect(buildMenuActions).toHaveBeenCalledTimes(1)

    await rerender(element(buildMenuActions))
    expect(buildMenuActions).toHaveBeenCalledTimes(1)

    const nextBuilder = jest.fn(() => menuActions)
    await rerender(element(nextBuilder))
    expect(nextBuilder).toHaveBeenCalledTimes(1)
  })

  test('leads the row menu with «Добавить в избранное» for a non-favorite sermon', async () => {
    mockFavoriteState.isFavorite = false

    await renderItem({ sermon: SERMON })

    expect(screen.getByText(ADD_TO_FAVORITES_TEXT)).toBeTruthy()
  })

  test('switches the row-menu label to removal for a favorite sermon', async () => {
    mockFavoriteState.isFavorite = true

    await renderItem({ sermon: SERMON })

    expect(screen.getByText(REMOVE_FROM_FAVORITES_TEXT)).toBeTruthy()
  })

  test('promotes the favorite item into the primary tile grid with a short label', async () => {
    mockFavoriteState.isFavorite = false

    await renderItem({ sermon: SERMON })

    expect(mockLeadingMenuActions).toEqual([expect.objectContaining({ primaryLabel: 'Избранное' })])
  })

  test('forwards the primary-tile wrapper so the add tile can be wrapped for onboarding', async () => {
    const renderPrimaryAction = jest.fn((tile: ReactElement) => tile)

    await renderItem({ renderPrimaryAction, sermon: SERMON })

    expect(mockRenderPrimaryAction).toBe(renderPrimaryAction)
  })

  test('pressing the favorite menu item toggles favorites with the row sermon snapshot', async () => {
    mockFavoriteState.isFavorite = false

    await renderItem({ sermon: SERMON })
    fireEvent.press(screen.getByText(ADD_TO_FAVORITES_TEXT))

    expect(mockFavoriteState.toggleFavorite).toHaveBeenCalledTimes(1)
  })
})
