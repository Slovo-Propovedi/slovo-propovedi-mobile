import { createPlaylistInlineRowLayout } from './playlistInlineRowLayout'
import { PLAYLIST_INLINE_ROW_STRIDE } from './PlaylistInlineView.styles'

describe('createPlaylistInlineRowLayout', () => {
  const getItemLayout = createPlaylistInlineRowLayout()

  test('measures rows from the content top, now aligned with the list frame', () => {
    expect(getItemLayout(null, 0).offset).toBe(0)
    expect(getItemLayout(null, 3).offset).toBe(PLAYLIST_INLINE_ROW_STRIDE * 3)
  })

  test('reports the row stride as the item length', () => {
    expect(getItemLayout(null, 2).length).toBe(PLAYLIST_INLINE_ROW_STRIDE)
    expect(getItemLayout(null, 2).index).toBe(2)
  })
})
