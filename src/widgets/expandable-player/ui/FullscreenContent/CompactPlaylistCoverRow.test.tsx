import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { FAVORITE_CLUSTER_WIDTH } from './favoriteButtonStyles'
import {
  PLAYLIST_COMPACT_COVER_SIZE,
  PLAYLIST_INLINE_COVER_BLOCK_HEIGHT,
} from './PlaylistInlineView.styles'

const renderRow = () => renderWithProviders(<CompactPlaylistCoverRow />)

const findCompactRow = () =>
  screen.root?.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return style?.flexDirection === 'row' && style?.marginBottom !== undefined
  })[0]

const findCoverSlot = () =>
  screen.root?.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return (
      style?.height === PLAYLIST_COMPACT_COVER_SIZE && style?.width === PLAYLIST_COMPACT_COVER_SIZE
    )
  })[0]

describe('<CompactPlaylistCoverRow>', () => {
  test('keeps the compact cover slot as an empty placeholder for the persistent cover', async () => {
    await renderRow()

    const slot = findCoverSlot()

    expect(slot).toBeTruthy()
    expect(slot?.children).toHaveLength(0)
  })

  test('reserves the title slot and the compact favorites slot for the persistent layers', async () => {
    await renderRow()
    const titleSlot = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.flex === 1 && style?.marginLeft !== undefined
    })[0]
    const favoritesSlot = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.width === FAVORITE_CLUSTER_WIDTH && style?.height === MIN_TOUCH_TARGET
    })[0]

    expect(titleSlot).toBeTruthy()
    expect(favoritesSlot).toBeTruthy()
  })

  test('renders no title text or favorite buttons of its own', async () => {
    const { queryByLabelText, queryByText } = await renderRow()

    expect(queryByText('Тестовая проповедь')).toBeNull()
    expect(queryByLabelText('Добавить в избранное')).toBeNull()
    expect(queryByLabelText('Добавить в плейлист')).toBeNull()
  })

  test('sizes the compact block to the band pin offset', async () => {
    await renderRow()

    const rowStyle = StyleSheet.flatten(findCompactRow()?.props.style)
    const coverStyle = StyleSheet.flatten(findCoverSlot()?.props.style)

    if (typeof rowStyle?.marginBottom !== 'number') throw new Error('row margin is not dp')
    if (typeof coverStyle?.height !== 'number') throw new Error('cover height is not dp')

    expect(coverStyle.height + rowStyle.marginBottom).toBe(PLAYLIST_INLINE_COVER_BLOCK_HEIGHT)
  })
})
