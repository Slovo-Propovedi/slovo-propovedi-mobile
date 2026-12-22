import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Text as MockText, View as MockView } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { IconButton } from 'shared/ui/icon-button'
import { TracksListItemContent } from './TracksListItemContent'

const mockIconSpy = jest.fn()
const mockFavoritePress = jest.fn()

jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: (props: { name: string }) => {
    mockIconSpy(props)
    return <MockText>{props.name}</MockText>
  },
}))

const mockProgressBarSpy = jest.fn()

jest.mock('shared/ui/progress-bar/ProgressBar', () => {
  const { View } = jest.requireActual('react-native')
  return {
    ProgressBar: (props: { color?: string; progress: number }) => {
      mockProgressBarSpy(props)
      return <View testID='progress-bar' />
    },
  }
})

const CLOUD_DOWNLOAD_ICON = 'cloud-download-outline'
const CLOCK_ICON = 'clock-outline'
const DOTS_ICON = 'dots-horizontal'
const PLAY_ICON = 'play'
const ARTWORK_TEST_ID = 'tracks-list-item-artwork'
const TEST_TITLE = 'Test Title'

const mockTheme = {
  backdrop: 'rgba(0, 0, 0, 0.5)',
  background: '#fff',
  card: '#f5f5f5',
  icon: '#000',
  onPrimary: '#fff',
  placeholder: '#aaa',
  primary: '#f16031',
  skeleton: '#e0e0e0',
  surface: '#e8e8e8',
  text: '#000',
  textMuted: '#666',
}

const baseProps = {
  dotsOnPress: jest.fn(),
  isAudioPlaying: false,
  isCached: false,
  isDownloading: false,
  isPlaying: false,
  isSermonCachingEnabled: true,
  progressValue: -1,
  theme: mockTheme,
  title: TEST_TITLE,
}

const FAVORITE_LABEL = 'Добавить в избранное'

const renderFavoriteTrigger = () => (
  <IconButton
    onPress={mockFavoritePress}
    Icon={<MockText>heart</MockText>}
    accessibilityLabel={FAVORITE_LABEL}
  />
)

describe('<TracksListItemContent>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
    mockFavoritePress.mockClear()
    mockProgressBarSpy.mockClear()
  })

  test('uses the horizontal three-dot menu glyph', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} />)

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: DOTS_ICON }))
  })

  test('default variant keeps the compact dots glyph', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} />)

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: DOTS_ICON, size: 20 }))
  })

  test('playlist variant tints the open dots with primary', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        isMenuOpen={true}
        variant='playlist'
        textColor='#ffffff'
      />,
    )

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.primary, name: DOTS_ICON, size: 26 }),
    )
  })

  test('playlist variant paints closed dots with the row palette text color', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} variant='playlist' textColor='#ffffff' />,
    )

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#ffffff', name: DOTS_ICON, size: 26 }),
    )
  })

  test('default variant keeps the muted dots color', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} />)

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: mockTheme.textMuted, name: DOTS_ICON, size: 20 }),
    )
  })

  test('playlist variant renders the title as one regular-weight ellipsized line', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} variant='playlist' textColor='#ffffff' />,
    )

    const title = screen.getByText(TEST_TITLE)

    expect(title).toHaveStyle({ fontSize: 18, fontWeight: '400' })
    expect(title.props.numberOfLines).toBe(1)
    expect(title.props.ellipsizeMode).toBe('tail')
  })

  test('playlist variant paints the subtitle semi-transparent text color', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        variant='playlist'
        textColor='#ffffff'
        subtitle='Подзаголовок'
      />,
    )

    expect(screen.getByText('Подзаголовок')).toHaveStyle({
      color: 'rgba(255, 255, 255, 0.65)',
      fontSize: 14,
    })
  })

  test('playlist variant paints the playing title with the palette text color', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        isPlaying={true}
        variant='playlist'
        textColor='#ffffff'
      />,
    )

    expect(screen.getAllByText(TEST_TITLE)[0]).toHaveStyle({ color: '#ffffff' })
    expect(screen.getAllByText(TEST_TITLE)[0]).not.toHaveStyle({ color: mockTheme.primary })
  })

  test('playlist variant paints the cache badge from the palette colors', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        variant='playlist'
        textColor='#ffffff'
        backgroundColor='#123456'
      />,
    )

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#123456', name: CLOUD_DOWNLOAD_ICON }),
    )
    expect(screen.getByText(CLOUD_DOWNLOAD_ICON).parent).toHaveStyle({
      backgroundColor: '#ffffff',
    })
  })

  test('playlist variant paints the playing badge from the palette colors', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        isPlaying={true}
        variant='playlist'
        textColor='#ffffff'
        backgroundColor='#123456'
      />,
    )

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#123456', name: PLAY_ICON }),
    )
    expect(screen.getByText(PLAY_ICON).parent).toHaveStyle({ backgroundColor: '#ffffff' })
  })

  test('playlist variant colors the listening progress bar from the palette', async () => {
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        progress={0.5}
        variant='playlist'
        textColor='#ffffff'
      />,
    )

    expect(mockProgressBarSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#ffffff', progress: 0.5 }),
    )
  })

  test('default variant leaves the listening progress bar on the theme', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} progress={0.5} />)

    expect(mockProgressBarSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: undefined, progress: 0.5 }),
    )
  })

  test('playlist variant rounds the artwork corner tighter than the default row', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} variant='playlist' textColor='#ffffff' />,
    )

    expect(screen.getByTestId(ARTWORK_TEST_ID).parent).toHaveStyle({ borderRadius: 4 })
  })

  test('renders cloud icon when not cached, not downloading, not queued', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} />)

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: CLOUD_DOWNLOAD_ICON }))
  })

  test('renders no cloud/clock indicator when sermon caching is disabled', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} isSermonCachingEnabled={false} />,
    )

    expect(mockIconSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: CLOUD_DOWNLOAD_ICON }),
    )
    expect(mockIconSpy).not.toHaveBeenCalledWith(expect.objectContaining({ name: CLOCK_ICON }))
  })

  test('renders clock icon when queued', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} isQueued={true} />)

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: CLOCK_ICON }))
    expect(mockIconSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: CLOUD_DOWNLOAD_ICON }),
    )
  })

  test('renders progress bar when downloading and no clock icon', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} progressValue={0.5} isDownloading={true} />,
    )

    expect(mockIconSpy).not.toHaveBeenCalledWith(expect.objectContaining({ name: CLOCK_ICON }))
    expect(mockIconSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: CLOUD_DOWNLOAD_ICON }),
    )
  })

  test('renders no icon when cached and not playing', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} isCached={true} />)

    expect(mockIconSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: CLOUD_DOWNLOAD_ICON }),
    )
    expect(mockIconSpy).not.toHaveBeenCalledWith(expect.objectContaining({ name: CLOCK_ICON }))
  })

  test('renders play icon when playing and not audio playing', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} isPlaying={true} />)

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: PLAY_ICON }))
    expect(mockIconSpy).not.toHaveBeenCalledWith(expect.objectContaining({ name: CLOCK_ICON }))
  })

  test('dims title and artwork when progress is 1', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} progress={1} />)

    expect(screen.getAllByText(TEST_TITLE)[0]).toHaveStyle({ color: mockTheme.textMuted })
    expect(screen.getByTestId(ARTWORK_TEST_ID).parent).toHaveStyle({ opacity: 0.5 })
  })

  test('playing wins over completed dimming', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} progress={1} isPlaying={true} />,
    )

    expect(screen.getAllByText(TEST_TITLE)[0]).toHaveStyle({ color: mockTheme.primary })
    expect(screen.getAllByText(TEST_TITLE)[0]).not.toHaveStyle({ color: mockTheme.textMuted })
    expect(screen.getByTestId(ARTWORK_TEST_ID).parent).toHaveStyle({ opacity: 0.6 })
  })

  test('does not dim when progress is below 1', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} progress={0.5} />)

    expect(screen.getAllByText(TEST_TITLE)[0]).not.toHaveStyle({ color: mockTheme.textMuted })
    expect(screen.getByTestId(ARTWORK_TEST_ID).parent).not.toHaveStyle({ opacity: 0.5 })
  })

  test('renders the favorites trigger when provided', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} favoriteButton={renderFavoriteTrigger()} />,
    )

    expect(screen.getByLabelText(FAVORITE_LABEL)).toBeTruthy()
  })

  test('does not render a favorites trigger without one', async () => {
    await renderWithProviders(<TracksListItemContent {...baseProps} />)

    expect(screen.queryByLabelText(FAVORITE_LABEL)).toBeNull()
  })

  test('wraps the favorites trigger through renderFavoriteButton when provided', async () => {
    const renderFavoriteButton = jest.fn((button: ReactElement) => (
      <MockView testID='favorite-wrapper'>{button}</MockView>
    ))
    await renderWithProviders(
      <TracksListItemContent
        {...baseProps}
        favoriteButton={renderFavoriteTrigger()}
        renderFavoriteButton={renderFavoriteButton}
      />,
    )

    expect(renderFavoriteButton).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('favorite-wrapper')).toBeTruthy()
    expect(screen.getByLabelText(FAVORITE_LABEL)).toBeTruthy()
  })

  test('pressing the favorites trigger calls its handler', async () => {
    await renderWithProviders(
      <TracksListItemContent {...baseProps} favoriteButton={renderFavoriteTrigger()} />,
    )

    fireEvent.press(screen.getByLabelText(FAVORITE_LABEL))

    expect(mockFavoritePress).toHaveBeenCalledTimes(1)
  })
})
