import { screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { buildHistoryMenuActions } from 'entities/listening-history'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { SermonSearchRow } from './SermonSearchRow'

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

// Mirrors the real row: the favorites heart exists only when a sermon snapshot is
// forwarded, so the assertion below fails if the prop stops being passed.
let mockForwardedSermon: { id: string } | undefined
let mockRowGutter: number | undefined
let mockListFocus: unknown
let mockMenuKeyPriority: number | undefined
let mockLeadingMenuActions: unknown
let mockRenderFavoriteButton: unknown

jest.mock('entities/track-list', () => {
  const { Text, View } = jest.requireActual('react-native')
  return {
    TracksListItem: (props: {
      leadingMenuActions?: unknown
      listFocus?: unknown
      menuActions?: Array<{ text: string }>
      menuKeyPriority?: number
      progress?: number
      renderFavoriteButton?: unknown
      rowGutter?: number
      sermon?: { id: string }
      subtitle?: string
      title: string
    }) => {
      mockForwardedSermon = props.sermon
      mockRowGutter = props.rowGutter
      mockListFocus = props.listFocus
      mockMenuKeyPriority = props.menuKeyPriority
      mockLeadingMenuActions = props.leadingMenuActions
      mockRenderFavoriteButton = props.renderFavoriteButton

      return (
        <View testID='tracks-list-item'>
          <Text>{props.title}</Text>
          {props.subtitle && <Text>{props.subtitle}</Text>}
          {props.menuActions?.map(action => (
            <Text key={action.text}>{action.text}</Text>
          ))}
          {props.progress != null && props.progress > 0 && (
            <View
              testID='progress-bar'
              accessibilityLabel={`${Math.round(props.progress * 100)}% progress`}
            />
          )}
          {props.sermon && <Text accessibilityLabel='Добавить в избранное' />}
        </View>
      )
    },
  }
})

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => [
    { icon: 'checkmark-done', onPress: jest.fn(), text: 'Пометить прослушанной' },
  ]),
}))

const PROGRESS_BAR_TEST_ID = 'progress-bar'
const SERMON_ID = 'search-sermon-1'
const MARK_ACTION_TEXT = 'Пометить прослушанной'
const FAVORITE_BUTTON_LABEL = 'Добавить в избранное'

const sermon: SermonData = {
  artist: 'Пастор',
  artwork: 'https://example.com/art.jpg',
  audioUrl: 'https://example.com/audio.mp3',
  id: SERMON_ID,
  title: 'Проповедь о вере',
}

const defaultProps = {
  onPress: jest.fn(),
  sermon,
}

const renderItem = (props?: Partial<React.ComponentProps<typeof SermonSearchRow>>) =>
  renderWithProviders(<SermonSearchRow {...defaultProps} {...props} />)

describe('<SermonSearchRow>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockMenuKeyPriority = undefined
    mockRenderFavoriteButton = undefined
  })

  test('forwards the favorite wrapper to TracksListItem', async () => {
    const favoriteButtonWrapper = jest.fn()

    await renderItem({ favoriteButtonWrapper })

    expect(mockRenderFavoriteButton).toBe(favoriteButtonWrapper)
  })

  test('lowers the search result row below the expanded player fallback in the MENU hierarchy', async () => {
    await renderItem()

    expect(mockMenuKeyPriority).toBe(-0.75)
  })

  test('does not duplicate the favorite toggle in the row menu on D-pad platforms', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    try {
      await renderItem()

      expect(mockLeadingMenuActions).toBeUndefined()
    } finally {
      isTvSpy.mockRestore()
      restorePlatform.restore()
    }
  })

  test('forwards title and artist-only subtitle to TracksListItem', async () => {
    await renderItem()

    expect(screen.getByText('Проповедь о вере')).toBeTruthy()
    expect(screen.getByText('Пастор')).toBeTruthy()
  })

  test('forwards the list focus gate to TracksListItem', async () => {
    const listFocus = { highlighted: false, tabIndex: -1 as const }
    await renderItem({ listFocus })

    expect(mockListFocus).toBe(listFocus)
  })

  test('composes subtitle with scripture when present', async () => {
    await renderItem({ sermon: { ...sermon, book: 'Матфея', chapter: 5, verse: 3 } })

    expect(screen.getByText('Пастор • Матфея 5:3')).toBeTruthy()
  })

  test('builds menuActions with mark item for not-in-history sermon', async () => {
    await renderItem()

    expect(buildHistoryMenuActions).toHaveBeenCalledWith({
      inHistory: false,
      isCompleted: false,
      playlist: undefined,
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
    expect(screen.getByText(MARK_ACTION_TEXT)).toBeTruthy()
  })

  test('threads onAddToPlaylist into the menu builder', async () => {
    const onAddToPlaylist = jest.fn()

    await renderItem({ onAddToPlaylist })

    expect(buildHistoryMenuActions).toHaveBeenCalledWith(
      expect.objectContaining({ onAddToPlaylist }),
    )
  })

  test('builds menuActions with remove item for in-history sermon', async () => {
    await renderItem({ inHistory: true })

    expect(buildHistoryMenuActions).toHaveBeenCalledWith({
      inHistory: true,
      isCompleted: false,
      playlist: undefined,
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
  })

  test('forwards progress prop to TracksListItem', async () => {
    await renderItem({ progress: 0.5 })

    expect(screen.getByTestId(PROGRESS_BAR_TEST_ID)).toBeTruthy()
    expect(screen.getByLabelText('50% progress')).toBeTruthy()
  })

  test('forwards the sermon so the favorites heart renders on the row', async () => {
    await renderItem()

    expect(screen.getByLabelText(FAVORITE_BUTTON_LABEL)).toBeTruthy()
    expect(mockForwardedSermon).toEqual(sermon)
  })

  test('forwards the row gutter to the track row', async () => {
    await renderItem({ rowGutter: 24 })

    expect(mockRowGutter).toBe(24)
  })
})
