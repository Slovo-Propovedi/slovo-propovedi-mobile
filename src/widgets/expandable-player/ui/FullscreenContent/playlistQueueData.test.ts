import { type PlaylistData } from 'entities/playlist'
import { buildQueueItems, QUEUE_HEADER_ITEMS, queueItemKey } from './playlistQueueData'

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [
    { artist: 'A', artwork: null, audioUrl: 'https://e/1.mp3', id: 's1', title: 'One' },
    { artist: 'B', artwork: null, audioUrl: 'https://e/2.mp3', id: 's2', title: 'Two' },
  ],
  title: 'Плейлист',
}

describe('buildQueueItems', () => {
  test('puts the sticky playlist header first', () => {
    const items = buildQueueItems(PLAYLIST)

    expect(items[0]).toEqual({ kind: 'header' })
    expect(items.slice(1).map(item => (item.kind === 'track' ? item.track.id : null))).toEqual([
      's1',
      's2',
    ])
  })

  test('keys the header separately from the track ids', () => {
    const items = buildQueueItems(PLAYLIST)

    expect(items.map(queueItemKey)).toEqual(['queue-header', 's1', 's2'])
  })

  test('reports the single leading header item used to offset track indices', () => {
    expect(QUEUE_HEADER_ITEMS).toBe(1)
  })
})
