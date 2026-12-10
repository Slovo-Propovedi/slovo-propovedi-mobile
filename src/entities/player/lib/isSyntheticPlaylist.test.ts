import { type PlaylistData } from 'entities/playlist/@x/player'
import { type SermonData } from 'entities/sermon/@x/player'
import { isSyntheticPlaylist } from './isSyntheticPlaylist'

const SERMON_ID = 'sermon-1'

const SERMON: SermonData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: SERMON_ID,
  title: 'Проповедь',
}

const buildPlaylist = (overrides: Partial<PlaylistData> = {}): PlaylistData => ({
  artwork: null,
  description: '',
  id: SERMON_ID,
  sermons: [SERMON],
  title: SERMON.title,
  ...overrides,
})

describe('isSyntheticPlaylist', () => {
  test.each<[string, null | PlaylistData]>([
    ['null playlist', null],
    ['id of another sermon', buildPlaylist({ id: 'other-playlist' })],
    ['empty queue', buildPlaylist({ sermons: [] })],
    ['more than one sermon', buildPlaylist({ sermons: [SERMON, { ...SERMON, id: 'sermon-2' }] })],
    ['queue holds another sermon', buildPlaylist({ sermons: [{ ...SERMON, id: 'sermon-2' }] })],
  ])('is false for %s', (_case, playlist) => {
    expect(isSyntheticPlaylist(playlist, SERMON_ID)).toBe(false)
  })

  test('is true for the synthetic single-sermon playlist', () => {
    expect(isSyntheticPlaylist(buildPlaylist(), SERMON_ID)).toBe(true)
  })
})
