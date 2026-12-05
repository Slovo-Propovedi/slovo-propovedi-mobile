import { type SermonData } from 'entities/sermon'
import { filterSermonsByQuery } from './filterSermonsByQuery'

const buildSermon = (overrides: Partial<SermonData>): SermonData => ({
  artist: 'Автор',
  artwork: null,
  id: 'sermon',
  title: 'Проповедь',
  ...overrides,
})

const FAITH = buildSermon({ artist: 'Иоанн Златоуст', id: 'faith', title: 'О вере' })
const HOPE = buildSermon({ artist: 'Пётр', id: 'hope', title: 'О надежде' })
const LOVE = buildSermon({ artist: 'Павел', id: 'love', title: 'О любви' })
const SERMONS = [FAITH, HOPE, LOVE]

describe('filterSermonsByQuery', () => {
  test('returns the full list for an empty or blank query', () => {
    expect(filterSermonsByQuery(SERMONS, '')).toBe(SERMONS)
    expect(filterSermonsByQuery(SERMONS, '   ')).toBe(SERMONS)
  })

  test('matches titles case-insensitively', () => {
    expect(filterSermonsByQuery(SERMONS, 'НАДЕЖДЕ')).toEqual([HOPE])
  })

  test('matches artists case-insensitively', () => {
    expect(filterSermonsByQuery(SERMONS, 'павел')).toEqual([LOVE])
  })

  test('ignores surrounding spaces', () => {
    expect(filterSermonsByQuery(SERMONS, '  вере  ')).toEqual([FAITH])
  })

  test('returns an empty list when nothing matches', () => {
    expect(filterSermonsByQuery(SERMONS, 'покаяние')).toEqual([])
  })
})
