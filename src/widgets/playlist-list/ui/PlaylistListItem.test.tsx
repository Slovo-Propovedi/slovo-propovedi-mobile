import { fireEvent } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { getListItemCardArtworkSize } from 'entities/list-item'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS } from 'shared/ui/theme'
import { type PlaylistListItemData } from '../model'
import { PlaylistListItem } from './PlaylistListItem'

const mockLetterAvatar = jest.fn()
const BASE_WIDTH = 390

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return { ...actual, useLayoutBaseWidth: () => BASE_WIDTH }
})

jest.mock('shared/ui', () => {
  const { View } = jest.requireActual('react-native')
  const { ListRowItem } = jest.requireActual('shared/ui/list-focus-container')

  return {
    CoverImage: () => <View />,
    ListRowItem,
    PlaylistLetterAvatar: (props: { size: number; title: string }) => {
      mockLetterAvatar(props)
      return <View />
    },
  }
})

const PLAYLIST_TITLE = 'Плейлист о вере'
const PLAYLIST_SUBTITLE = 'Описание плейлиста'
const PLAYLIST_ARTWORK = 'https://example.test/cover.jpg'
const ARTWORK_NODE_TEXT = 'маркер'
const LONG_PLAYLIST_TITLE = 'Очень длинное название плейлиста '.repeat(5)

const makeItem = (overrides: Partial<PlaylistListItemData> = {}): PlaylistListItemData => ({
  artwork: null,
  id: 'playlist-1',
  title: PLAYLIST_TITLE,
  ...overrides,
})

describe('<PlaylistListItem>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders the playlist title', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistListItem item={makeItem()} onPress={jest.fn()} />,
    )

    expect(getByText(PLAYLIST_TITLE)).toBeTruthy()
  })

  test('renders a long multiline title fully', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistListItem onPress={jest.fn()} item={makeItem({ title: LONG_PLAYLIST_TITLE })} />,
    )

    expect(getByText(LONG_PLAYLIST_TITLE)).toBeTruthy()
  })

  test('renders the subtitle when present', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistListItem onPress={jest.fn()} item={makeItem({ subtitle: PLAYLIST_SUBTITLE })} />,
    )

    expect(getByText(PLAYLIST_SUBTITLE)).toBeTruthy()
  })

  test('does not render the subtitle when absent', async () => {
    const { queryByText } = await renderWithProviders(
      <PlaylistListItem item={makeItem()} onPress={jest.fn()} />,
    )

    expect(queryByText(PLAYLIST_SUBTITLE)).toBeNull()
  })

  test('renders a flat self-margined card row', async () => {
    const { container } = await renderWithProviders(
      <PlaylistListItem item={makeItem()} onPress={jest.fn()} />,
    )

    const rows = container.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return node.type === 'View' && style?.paddingVertical === INDENTS.medium
    })

    expect(rows).toHaveLength(1)
    const rowStyle = StyleSheet.flatten(rows[0].props.style)
    // The row is transparent: no card fill and no radius, like the track rows.
    expect(rowStyle.backgroundColor).toBeUndefined()
    expect(rowStyle.borderRadius).toBeUndefined()
    expect(rowStyle.marginHorizontal).toBe(INDENTS.middle)
    expect(rowStyle.paddingHorizontal).toBe(INDENTS.middle)
  })

  test('renders the letter tile at the standard artwork size when artwork is absent', async () => {
    await renderWithProviders(<PlaylistListItem item={makeItem()} onPress={jest.fn()} />)

    expect(mockLetterAvatar).toHaveBeenCalledWith({
      size: getListItemCardArtworkSize(BASE_WIDTH),
      title: PLAYLIST_TITLE,
    })
  })

  test('does not render the letter tile when artwork is present', async () => {
    await renderWithProviders(
      <PlaylistListItem onPress={jest.fn()} item={makeItem({ artwork: PLAYLIST_ARTWORK })} />,
    )

    expect(mockLetterAvatar).not.toHaveBeenCalled()
  })

  test('prefers artworkNode over the fallback letter tile', async () => {
    const { getByText } = await renderWithProviders(
      <PlaylistListItem
        onPress={jest.fn()}
        item={makeItem({ artworkNode: <Text>{ARTWORK_NODE_TEXT}</Text> })}
      />,
    )

    expect(getByText(ARTWORK_NODE_TEXT)).toBeTruthy()
    expect(mockLetterAvatar).not.toHaveBeenCalled()
  })

  test('fires onPress when the row is pressed', async () => {
    const onPress = jest.fn()
    const { getByText } = await renderWithProviders(
      <PlaylistListItem item={makeItem()} onPress={onPress} />,
    )

    fireEvent.press(getByText(PLAYLIST_TITLE))

    expect(onPress).toHaveBeenCalledTimes(1)
  })
})
