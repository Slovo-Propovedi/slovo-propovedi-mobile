import { type RenderResult, screen } from '@testing-library/react-native'
import { type ListRenderItem, StyleSheet, Text } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistTrackList } from './PlaylistTrackList'
import { type TracksListData } from './usePlaylistNavigationOptions'

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useScreenChromePadding: () => ({ bottomChromeHeight: 0, topChromeHeight: 0 }),
}))

const RESERVE = 158
const LIST_TEST_ID = 'playlist-track-list'
const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const buildTrack = (id: string, title: string): TracksListData[number] => ({
  artwork: null,
  audioUrl: undefined,
  blurhash: null,
  id,
  imageHeight: null,
  imageWidth: null,
  sermon: { artist: 'Автор', artwork: null, id, title },
  subtitle: '',
  title,
})

const DATA = [buildTrack('sermon-1', 'Первая'), buildTrack('sermon-2', 'Вторая')]

const renderRow: ListRenderItem<TracksListData[number]> = ({ item }) => <Text>{item.title}</Text>

const listElement = ({
  contentPull = 0,
  data = DATA,
  emptyMessageColor,
  reserveHeight = RESERVE,
}: {
  contentPull?: number
  data?: TracksListData
  emptyMessageColor?: string
  reserveHeight?: number
} = {}) => (
  <PlaylistTrackList
    data={data}
    style={{ flex: 1 }}
    emptyMessage='Пусто'
    onScroll={jest.fn()}
    renderItem={renderRow}
    pullGesture={Gesture.Pan()}
    reserveHeight={reserveHeight}
    contentPull={shared(contentPull)}
    emptyMessageColor={emptyMessageColor}
    headerElement={<Text>Заголовок</Text>}
  />
)

const translations = (container: RenderResult['container']): number[] =>
  container
    .queryAll(node => Array.isArray(StyleSheet.flatten(node.props.style)?.transform))
    .map(node => {
      const transform = StyleSheet.flatten(node.props.style).transform as Array<{
        translateY?: number
      }>

      return transform[0]?.translateY ?? 0
    })

const footerHeights = (container: RenderResult['container']): number[] =>
  container
    .queryAll(node => typeof StyleSheet.flatten(node.props.style)?.height === 'number')
    .map(node => Number(StyleSheet.flatten(node.props.style).height))

describe('<PlaylistTrackList>', () => {
  test('tunes the virtualization window like the offline list', async () => {
    const { getByTestId } = await renderWithProviders(listElement())
    const list = getByTestId(LIST_TEST_ID)

    expect(list.props.initialNumToRender).toBe(8)
    expect(list.props.maxToRenderPerBatch).toBe(8)
    expect(list.props.windowSize).toBe(7)
  })

  test('anchors the first visible row while the in-flow header reflows', async () => {
    const { getByTestId } = await renderWithProviders(listElement())

    // A rotation changes the hero header height and would otherwise shift every
    // scrolled row by that delta under a fixed content offset. VirtualizedList
    // shifts the requested index by one for the ListHeaderComponent, so the
    // first data row (not the header itself) is the anchor.
    expect(getByTestId(LIST_TEST_ID).props.maintainVisibleContentPosition).toEqual({
      minIndexForVisible: 1,
    })
  })

  test('falls back to a unique key for a row without an id', async () => {
    const { getByTestId } = await renderWithProviders(listElement())

    expect(getByTestId(LIST_TEST_ID).props.keyExtractor({ id: undefined }, 3)).toBe(
      'playlist-track-3',
    )
  })

  test('moves every sermon row and its separator with the pull', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42 }))

    expect(translations(container)).toEqual([42, 42, 42])
  })

  test('keeps the header at its anchor while the cells translate', async () => {
    const { container, getByText } = await renderWithProviders(listElement({ contentPull: 42 }))

    expect(StyleSheet.flatten(getByText('Заголовок').props.style)?.transform).toBeUndefined()
    expect(translations(container)).toEqual([42, 42, 42])
  })

  test('clamps the cells to the cover reserve, like the hero', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: RESERVE * 4 }))

    expect(translations(container)).toEqual([RESERVE, RESERVE, RESERVE])
  })

  test('returns the cells to rest when the pull collapses to zero', async () => {
    const { container, rerender } = await renderWithProviders(listElement({ contentPull: 42 }))
    expect(translations(container)).toEqual([42, 42, 42])

    await rerender(listElement())

    expect(translations(container)).toEqual([0, 0, 0])
  })

  test('translates the empty message with the pull', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42, data: [] }))

    expect(translations(container)).toEqual([42])
  })

  test('reserves the frozen pull as extra scroll room at the list end', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: 42 }))

    expect(footerHeights(container)).toContain(42)
  })

  test('clamps the end reserve to the cover reserve, like the rows', async () => {
    const { container } = await renderWithProviders(listElement({ contentPull: RESERVE * 4 }))

    expect(footerHeights(container)).toContain(RESERVE)
  })

  test('shrinks the end reserve to zero as the pull settles', async () => {
    const { container, rerender } = await renderWithProviders(listElement({ contentPull: 42 }))
    expect(footerHeights(container)).toContain(42)

    await rerender(listElement())

    expect(footerHeights(container)).not.toContain(42)
  })

  test('colors the empty message from the palette', async () => {
    await renderWithProviders(
      listElement({ data: [], emptyMessageColor: 'rgba(255, 255, 255, 0.75)' }),
    )

    expect(screen.getByText('Пусто')).toHaveStyle({ color: 'rgba(255, 255, 255, 0.75)' })
  })
})
