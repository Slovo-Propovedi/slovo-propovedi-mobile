import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { buildPlaylistFooterSummary } from './playlistScreenSummary'

const PREACHER_FULL_NAME = 'Вовк Андрей Александрович'
const PREACHER_SHORT_NAME = 'Вовк Андрей'
const AVATAR_URI = 'https://example.com/a.png'

const buildPreacher = (overrides: Partial<APITypes.PreacherEntity> = {}) =>
  preachersMocks.getPreacherControllerFindOneResponseMock(overrides)

const buildSermon = (overrides: Partial<SermonData> = {}): SermonData => ({
  artist: 'Проповедник',
  artwork: null,
  id: 'sermon-1',
  title: 'Проповедь',
  ...overrides,
})

const buildPlaylist = (overrides: Partial<PlaylistData> = {}): PlaylistData => ({
  artwork: null,
  id: 'playlist-1',
  sermons: [buildSermon()],
  title: 'Плейлист',
  ...overrides,
})

describe('buildPlaylistFooterSummary', () => {
  test('uses server aggregates when both are present', () => {
    const playlist = buildPlaylist({
      durationSeconds: 3600,
      preachers: [
        buildPreacher({ avatar: null, id: 'p-1', name: PREACHER_FULL_NAME }),
        buildPreacher({ avatar: AVATAR_URI, id: 'p-2', name: 'Иванов Иван' }),
      ],
      sermons: [buildSermon({ id: 's1' }), buildSermon({ id: 's2' })],
    })

    expect(buildPlaylistFooterSummary(playlist)).toEqual({
      count: 2,
      preachers: [
        { avatar: null, id: 'p-1', name: PREACHER_FULL_NAME },
        { avatar: AVATAR_URI, id: 'p-2', name: 'Иванов Иван' },
      ],
      totalDurationSeconds: 3600,
    })
  })

  test('keeps a null server duration', () => {
    const playlist = buildPlaylist({
      durationSeconds: null,
      preachers: [],
      sermons: [buildSermon({ durationSeconds: 600, id: 's1' })],
    })

    expect(buildPlaylistFooterSummary(playlist).totalDurationSeconds).toBeNull()
  })

  test('takes the server path when only preachers are present', () => {
    const playlist = buildPlaylist({
      preachers: [buildPreacher({ avatar: null, id: 'p-1', name: PREACHER_SHORT_NAME })],
      sermons: [buildSermon({ durationSeconds: 600, id: 's1' })],
    })

    expect(buildPlaylistFooterSummary(playlist)).toEqual({
      count: 1,
      preachers: [{ avatar: null, id: 'p-1', name: PREACHER_SHORT_NAME }],
      totalDurationSeconds: null,
    })
  })

  test('takes the server path when only duration is present', () => {
    const playlist = buildPlaylist({
      durationSeconds: 600,
      sermons: [buildSermon({ artist: 'Клиентский Проповедник', id: 's1' })],
    })

    expect(buildPlaylistFooterSummary(playlist)).toEqual({
      count: 1,
      preachers: [],
      totalDurationSeconds: 600,
    })
  })

  test('computes count, duration and preachers client-side for local playlists', () => {
    const playlist = buildPlaylist({
      sermons: [
        buildSermon({ artist: PREACHER_FULL_NAME, durationSeconds: 1800, id: 's1' }),
        buildSermon({ artist: PREACHER_FULL_NAME, durationSeconds: 1200, id: 's2' }),
        buildSermon({ artist: '', durationSeconds: 60, id: 's3' }),
      ],
    })

    expect(buildPlaylistFooterSummary(playlist)).toEqual({
      count: 3,
      preachers: [{ avatar: null, name: PREACHER_FULL_NAME }],
      totalDurationSeconds: 3060,
    })
  })

  test('reports null local duration when any sermon duration is unknown', () => {
    const playlist = buildPlaylist({
      sermons: [
        buildSermon({ durationSeconds: 600, id: 's1' }),
        buildSermon({ durationSeconds: null, id: 's2' }),
      ],
    })

    expect(buildPlaylistFooterSummary(playlist).totalDurationSeconds).toBeNull()
  })

  test('returns an empty summary for an empty playlist', () => {
    expect(buildPlaylistFooterSummary(buildPlaylist({ sermons: [] }))).toEqual({
      count: 0,
      preachers: [],
      totalDurationSeconds: null,
    })
  })

  test('returns an empty summary for an empty server playlist', () => {
    const playlist = buildPlaylist({
      durationSeconds: 3600,
      preachers: [buildPreacher({ avatar: null, id: 'p-1', name: PREACHER_SHORT_NAME })],
      sermons: [],
    })

    expect(buildPlaylistFooterSummary(playlist)).toEqual({
      count: 0,
      preachers: [],
      totalDurationSeconds: null,
    })
  })
})
