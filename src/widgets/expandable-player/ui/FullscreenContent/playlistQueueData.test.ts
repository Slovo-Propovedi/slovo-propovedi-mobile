import { type PlaylistData } from 'entities/playlist'
import { buildQueueItems, QUEUE_HEADER_ITEMS, queueItemKey } from './playlistQueueData'

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [
    { artist: 'A', artwork: null, audioUrl: 'https://e/1.mp3', id: 's1', title: 'One' },
    { artist: 'B', artwork: null, audioUrl: 'https://e/2.mp3', id: 's2', title: 'Two' },
    { artist: 'C', artwork: null, audioUrl: 'https://e/3.mp3', id: 's3', title: 'Three' },
  ],
  title: 'Плейлист',
}

const trackIds = (items: ReturnType<typeof buildQueueItems>) =>
  items.slice(1).map(item => (item.kind === 'track' ? item.track.id : null))

describe('buildQueueItems', () => {
  test('puts the sticky continuation header first and the sermons after the current one', () => {
    const items = buildQueueItems(PLAYLIST, 's2')

    expect(items[0]).toEqual({ kind: 'header' })
    expect(trackIds(items)).toEqual(['s3'])
  })

  test('omits the current sermon and every sermon before it', () => {
    const items = buildQueueItems(PLAYLIST, 's1')

    expect(trackIds(items)).toEqual(['s2', 's3'])
  })

  test('falls back to the full playlist when the current sermon is not in it', () => {
    const items = buildQueueItems(PLAYLIST, 'missing')

    expect(items[0]).toEqual({ kind: 'header' })
    expect(trackIds(items)).toEqual(['s1', 's2', 's3'])
  })

  test('falls back to the full playlist when the current sermon id is absent', () => {
    expect(trackIds(buildQueueItems(PLAYLIST))).toEqual(['s1', 's2', 's3'])
  })

  test('renders only the header when the current sermon is the last one', () => {
    const items = buildQueueItems(PLAYLIST, 's3')

    expect(items).toEqual([{ kind: 'header' }])
  })

  test('keys the header separately from the track ids', () => {
    const items = buildQueueItems(PLAYLIST, 's1')

    expect(items.map(queueItemKey)).toEqual(['queue-header', 's2', 's3'])
  })

  test('reports the single leading header item used to offset track indices', () => {
    expect(QUEUE_HEADER_ITEMS).toBe(1)
  })
})
