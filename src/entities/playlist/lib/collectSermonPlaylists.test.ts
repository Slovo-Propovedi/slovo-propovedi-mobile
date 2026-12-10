import { type SermonData } from 'entities/sermon/@x/playlist'
import { type SermonShape } from 'shared/model'
import { FAVORITES_PLAYLIST, type LocalPlaylistData } from '../localPlaylists'
import { collectSermonPlaylists } from './collectSermonPlaylists'
import { type PlaylistData } from './playlistDataSchema'

const SERMON: SermonData = {
  artist: 'Проповедник',
  artwork: null,
  id: 'sermon-1',
  title: 'Проповедь',
}
const SERMON_SHAPE: SermonShape = {
  artist: SERMON.artist,
  artwork: SERMON.artwork,
  id: SERMON.id,
  title: SERMON.title,
}
const SERVER_PLAYLIST: PlaylistData = {
  artwork: null,
  id: '11111111-1111-4111-8111-111111111111',
  sermons: [],
  title: 'Серверный плейлист',
}

const localPlaylist = (id: string, title: string, sermons: SermonShape[]): LocalPlaylistData => ({
  id,
  sermonIds: sermons.map(sermon => sermon.id),
  sermons,
  title,
})

describe('collectSermonPlaylists', () => {
  test('returns the server memberships when no local playlist holds the sermon', () => {
    expect(collectSermonPlaylists([], { ...SERMON, playlists: [SERVER_PLAYLIST] })).toEqual([
      SERVER_PLAYLIST,
    ])
  })

  test('maps a local playlist holding the sermon to PlaylistData', () => {
    expect(
      collectSermonPlaylists([localPlaylist('local-1', 'Мой', [SERMON_SHAPE])], SERMON),
    ).toEqual([{ artwork: null, id: 'local-1', sermons: [SERMON_SHAPE], title: 'Мой' }])
  })

  test('lists server memberships before local playlists', () => {
    const sermon: SermonData = { ...SERMON, playlists: [SERVER_PLAYLIST] }

    expect(
      collectSermonPlaylists([localPlaylist('local-1', 'Мой', [SERMON_SHAPE])], sermon),
    ).toEqual([
      SERVER_PLAYLIST,
      { artwork: null, id: 'local-1', sermons: [SERMON_SHAPE], title: 'Мой' },
    ])
  })

  test('includes favorites when it holds the sermon', () => {
    const favorites = localPlaylist(FAVORITES_PLAYLIST.id, FAVORITES_PLAYLIST.title, [SERMON_SHAPE])

    expect(collectSermonPlaylists([favorites], SERMON)).toEqual([
      {
        artwork: null,
        id: FAVORITES_PLAYLIST.id,
        sermons: [SERMON_SHAPE],
        title: FAVORITES_PLAYLIST.title,
      },
    ])
  })

  test('ignores local playlists that do not hold the sermon', () => {
    const otherSermon: SermonShape = { ...SERMON_SHAPE, id: 'sermon-2' }

    expect(
      collectSermonPlaylists([localPlaylist('local-1', 'Мой', [otherSermon])], SERMON),
    ).toEqual([])
  })
})
