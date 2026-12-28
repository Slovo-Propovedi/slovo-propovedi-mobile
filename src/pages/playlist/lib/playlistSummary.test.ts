import { type SermonData } from 'entities/sermon'
import { computePlaylistSummary } from './playlistSummary'

const buildSermon = (overrides: Partial<SermonData> = {}): SermonData => ({
  artist: 'Проповедник',
  artwork: null,
  id: 'sermon-1',
  title: 'Проповедь',
  ...overrides,
})

describe('computePlaylistSummary', () => {
  test('returns count equal to sermons length', () => {
    const sermons = [buildSermon({ id: 's1' }), buildSermon({ id: 's2' })]

    expect(computePlaylistSummary(sermons).count).toBe(2)
  })

  test('sums durations when all are known', () => {
    const sermons = [
      buildSermon({ durationSeconds: 1800, id: 's1' }),
      buildSermon({ durationSeconds: 1200, id: 's2' }),
    ]

    expect(computePlaylistSummary(sermons)).toEqual({ count: 2, totalDurationSeconds: 3000 })
  })

  test('returns null total when any duration is null', () => {
    const sermons = [
      buildSermon({ durationSeconds: 1800, id: 's1' }),
      buildSermon({ durationSeconds: null, id: 's2' }),
    ]

    expect(computePlaylistSummary(sermons)).toEqual({ count: 2, totalDurationSeconds: null })
  })

  test('returns null total when any duration is undefined', () => {
    const sermons = [
      buildSermon({ durationSeconds: 1800, id: 's1' }),
      buildSermon({ durationSeconds: undefined, id: 's2' }),
    ]

    expect(computePlaylistSummary(sermons)).toEqual({ count: 2, totalDurationSeconds: null })
  })

  test('returns count 0 and null total for empty array', () => {
    expect(computePlaylistSummary([])).toEqual({ count: 0, totalDurationSeconds: null })
  })
})
