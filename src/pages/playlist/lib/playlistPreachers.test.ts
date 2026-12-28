import { type SermonData } from 'entities/sermon'
import { getPlaylistPreachers } from './playlistPreachers'

const makeSermon = (artist: string, id = artist): SermonData => ({
  artist,
  artwork: null,
  id,
  title: `Sermon ${id}`,
})

describe('getPlaylistPreachers', () => {
  test('returns preachers unique by exact artist string in order of first appearance', () => {
    const sermons = [
      makeSermon('Вовк Андрей Александрович', '1'),
      makeSermon('Иванов Иван Иванович', '2'),
      makeSermon('Вовк Андрей Александрович', '3'),
      makeSermon('вовк андрей александрович', '4'),
    ]

    expect(getPlaylistPreachers(sermons)).toEqual([
      { artist: 'Вовк Андрей Александрович', initials: 'АА', shortName: 'Вовк А.А' },
      { artist: 'Иванов Иван Иванович', initials: 'ИИ', shortName: 'Иванов И.И' },
      { artist: 'вовк андрей александрович', initials: 'аа', shortName: 'вовк а.а' },
    ])
  })

  test('excludes blank and whitespace-only artists', () => {
    const sermons = [makeSermon('', '1'), makeSermon('   ', '2'), makeSermon('Петров Петр', '3')]

    expect(getPlaylistPreachers(sermons)).toEqual([
      { artist: 'Петров Петр', initials: 'П', shortName: 'Петров П.' },
    ])
  })

  test('returns empty array for empty input', () => {
    expect(getPlaylistPreachers([])).toEqual([])
  })
})
