import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type TestInstance } from 'test-renderer'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { renderWithProviders } from 'shared/mocks'
import { type PreacherPressTarget } from 'shared/routing'
import { INDENTS, LightTheme } from 'shared/ui/theme'
import { derivePaletteColors, deriveTileColor } from '../lib/paletteColors'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { PlaylistSummaryFooter } from './PlaylistSummaryFooter'

const PREACHER_ARTIST = 'Вовк Андрей Александрович'
const PREACHER_SHORT_NAME = 'Вовк А.А'
const PREACHER_INITIALS = 'АА'
const PREACHER_ID = 'preacher-1'
const SLIDER_TITLE = 'Проповедники в этом плейлисте'
const SLIDER_ROOT_TEST_ID = 'slider-root'
const DARK_DOMINANT = '#000000'
const LIGHT_DOMINANT = '#ffffff'
const TILE_COLOR = deriveTileColor(LightTheme.primary, DARK_DOMINANT)

const findTileAncestor = (element: TestInstance, color = TILE_COLOR): null | TestInstance => {
  let current: null | TestInstance = element.parent

  while (current !== null) {
    if (StyleSheet.flatten(current.props.style)?.backgroundColor === color) return current
    current = current.parent
  }

  return null
}

const getArtworkStyle = (
  container: Awaited<ReturnType<typeof renderWithProviders>>['container'],
  uri: string,
) => {
  const image = container.queryAll(node => node.props?.source?.uri === uri)[0]
  if (!image) throw new Error('artwork image not found')

  let node = image.parent
  while (node) {
    const style = StyleSheet.flatten(node.props.style)
    if (style?.width != null && style?.height != null) return style
    node = node.parent
  }

  throw new Error('artwork tile not found')
}

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const buildSummary = (overrides: Partial<FooterSummary> = {}): FooterSummary => ({
  count: 1,
  preachers: [],
  totalDurationSeconds: null,
  ...overrides,
})

const renderFooter = async ({
  dominantColor = DARK_DOMINANT,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight = 158,
  summary,
  textColor = '#ffffff',
}: {
  dominantColor?: string
  onPressPreacher?: (target: PreacherPressTarget) => void
  onPressPreachersTitle?: () => void
  reserveHeight?: number
  summary: FooterSummary
  textColor?: string
}) =>
  renderWithProviders(
    <PlaylistSummaryFooter
      summary={summary}
      textColor={textColor}
      contentPull={shared(0)}
      dominantColor={dominantColor}
      reserveHeight={reserveHeight}
      onPressPreacher={onPressPreacher}
      separatorColor='rgba(255,255,255,0.2)'
      onPressPreachersTitle={onPressPreachersTitle}
    />,
  )

describe('<PlaylistSummaryFooter>', () => {
  test('renders singular count without duration when duration is unknown', async () => {
    await renderFooter({ summary: buildSummary({ count: 1 }) })

    expect(screen.getByText('1 проповедь')).toBeTruthy()
  })

  test('omits the duration part when the total is under a minute', async () => {
    await renderFooter({ summary: buildSummary({ count: 2, totalDurationSeconds: 50 }) })

    expect(screen.getByText('2 проповеди')).toBeTruthy()
  })

  test('omits the duration part at 59 seconds', async () => {
    await renderFooter({ summary: buildSummary({ count: 1, totalDurationSeconds: 59 }) })

    expect(screen.getByText('1 проповедь')).toBeTruthy()
  })

  test('renders few-form count with formatted duration', async () => {
    await renderFooter({ summary: buildSummary({ count: 2, totalDurationSeconds: 3600 }) })

    expect(screen.getByText('2 проповеди, 1 час')).toBeTruthy()
  })

  test('renders many-form hours with the count for long playlists', async () => {
    await renderFooter({ summary: buildSummary({ count: 5, totalDurationSeconds: 36000 }) })

    expect(screen.getByText('5 проповедей, 10 часов')).toBeTruthy()
  })

  test('renders many-form count without duration part when the total is unknown', async () => {
    await renderFooter({ summary: buildSummary({ count: 5 }) })

    expect(screen.getByText('5 проповедей')).toBeTruthy()
  })

  test('renders nothing for an empty summary', async () => {
    await renderFooter({ summary: buildSummary({ count: 0 }) })

    expect(screen.queryByText(/проповед/)).toBeNull()
  })

  test('renders a top divider with the separator color', async () => {
    const { toJSON } = await renderFooter({
      summary: buildSummary({ count: 1, totalDurationSeconds: 60 }),
    })
    const seen = new WeakSet<object>()
    const tree = JSON.stringify(toJSON(), (_, value) => {
      if (typeof value !== 'object' || value === null) return value
      if (seen.has(value)) return undefined
      seen.add(value)
      return value
    })

    expect(tree).toContain('"borderTopWidth":')
    expect(tree).toContain('"borderTopColor":"rgba(255,255,255,0.2)"')
  })

  test('applies text color to the summary line', async () => {
    await renderFooter({
      summary: buildSummary({ count: 1, totalDurationSeconds: 60 }),
      textColor: '#112233',
    })

    expect(screen.getByText('1 проповедь, 1 минута')).toHaveStyle({ color: '#112233' })
  })

  test('applies the palette text color to the slider title and captions', async () => {
    await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
      textColor: '#112233',
    })

    expect(screen.getByTestId('title')).toHaveStyle({ color: '#112233' })
    expect(screen.getByText(PREACHER_SHORT_NAME)).toHaveStyle({ color: '#112233' })
  })

  test('renders preachers slider title when at least one preacher exists', async () => {
    await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    expect(screen.getByLabelText(SLIDER_TITLE)).toBeTruthy()
  })

  test('renders preacher short name caption for a full-name preacher', async () => {
    await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    expect(screen.getByText(PREACHER_SHORT_NAME)).toBeTruthy()
  })

  test('does not render preachers slider when there are no preachers', async () => {
    await renderFooter({ summary: buildSummary({ preachers: [] }) })

    expect(screen.queryByText(SLIDER_TITLE)).toBeNull()
  })

  test('invokes onPressPreachersTitle when the slider title is pressed', async () => {
    const onPressPreachersTitle = jest.fn()
    await renderFooter({
      onPressPreachersTitle,
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    fireEvent.press(screen.getByLabelText(SLIDER_TITLE))

    expect(onPressPreachersTitle).toHaveBeenCalledTimes(1)
  })

  test('forwards a server preacher card press with the preacher id and identity', async () => {
    const avatar = 'https://example.com/avatar.png'
    const onPressPreacher = jest.fn()
    await renderFooter({
      onPressPreacher,
      summary: buildSummary({
        preachers: [{ avatar, id: PREACHER_ID, name: PREACHER_ARTIST }],
      }),
    })

    fireEvent.press(screen.getByText(PREACHER_SHORT_NAME))

    expect(onPressPreacher).toHaveBeenCalledWith({
      identity: { avatar, id: PREACHER_ID, name: PREACHER_ARTIST },
      preacher: PREACHER_ID,
    })
  })

  test('forwards a local preacher card press with the artist name', async () => {
    const onPressPreacher = jest.fn()
    await renderFooter({
      onPressPreacher,
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    fireEvent.press(screen.getByText(PREACHER_SHORT_NAME))

    expect(onPressPreacher).toHaveBeenCalledWith({ artist: PREACHER_ARTIST })
  })

  test('renders the summary line outside the preachers tile', async () => {
    await renderFooter({
      summary: buildSummary({
        count: 1,
        preachers: [{ avatar: null, name: PREACHER_ARTIST }],
        totalDurationSeconds: 60,
      }),
    })

    expect(findTileAncestor(screen.getByText('1 проповедь, 1 минута'))).toBeNull()
  })

  test('keeps the preachers slider inside its own tile', async () => {
    await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    const tile = findTileAncestor(screen.getByTestId(SLIDER_ROOT_TEST_ID))

    expect(tile).not.toBeNull()
    expect(StyleSheet.flatten(tile?.props.style)).toMatchObject({
      backgroundColor: TILE_COLOR,
      paddingBottom: INDENTS.medium,
    })
  })

  test('paints the tile with the brand-hue pastel of a light playlist palette', async () => {
    const lightTile = deriveTileColor(LightTheme.primary, LIGHT_DOMINANT)
    await renderFooter({
      dominantColor: LIGHT_DOMINANT,
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    const tile = findTileAncestor(screen.getByTestId(SLIDER_ROOT_TEST_ID), lightTile)

    expect(tile).not.toBeNull()
    expect(lightTile).not.toBe(TILE_COLOR)
    expect(derivePaletteColors(TILE_COLOR).isDark).toBe(true)
    expect(derivePaletteColors(lightTile).isDark).toBe(false)
  })

  test('keeps white palette captions on the dark tile of a dark playlist palette', async () => {
    await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    const tile = findTileAncestor(screen.getByTestId(SLIDER_ROOT_TEST_ID))

    expect(tile).not.toBeNull()
    expect(derivePaletteColors(TILE_COLOR).text).toBe('#ffffff')
    expect(screen.getByText(PREACHER_SHORT_NAME)).toHaveStyle({ color: '#ffffff' })
  })

  test('does not paint the preachers tile when there are no preachers', async () => {
    const { container } = await renderFooter({ summary: buildSummary({ preachers: [] }) })

    const tiles = container.queryAll(
      node => StyleSheet.flatten(node.props?.style)?.backgroundColor === TILE_COLOR,
    )

    expect(tiles).toHaveLength(0)
  })

  test('renders the branded round placeholder with decorative preacher initials in the preachers slider', async () => {
    const { container } = await renderFooter({
      summary: buildSummary({ preachers: [{ avatar: null, name: PREACHER_ARTIST }] }),
    })

    const placeholder = container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)
    expect(placeholder).toHaveLength(1)
    expect(screen.getByText(PREACHER_INITIALS).props.accessible).toBe(false)

    const artworkStyle = getArtworkStyle(container, APP_ICON_URI)
    expect(artworkStyle.width).toEqual(artworkStyle.height)
    expect(artworkStyle.borderRadius).toBe(Number(artworkStyle.width) / 2)
  })
})
