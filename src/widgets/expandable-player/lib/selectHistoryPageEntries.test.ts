import { type ListeningHistoryEntry } from 'entities/listening-history'
import { selectHistoryPageEntries } from './selectHistoryPageEntries'

const makeEntry = (id: string, lastPlayedAt: number): ListeningHistoryEntry => ({
  durationMs: 1000,
  lastPlayedAt,
  playlist: {
    artwork: null,
    id: `playlist-${id}`,
    sermons: [],
    title: `Плейлист ${id}`,
  },
  positionMs: 0,
  sermon: {
    artist: 'Автор',
    artwork: null,
    audioUrl: `https://example.com/${id}.mp3`,
    id,
    title: `Проповедь ${id}`,
  },
})

describe('selectHistoryPageEntries', () => {
  test('lists history newest first', () => {
    const result = selectHistoryPageEntries(
      [makeEntry('a', 1000), makeEntry('c', 3000), makeEntry('b', 2000)],
      undefined,
    )

    expect(result.map(entry => entry.sermon?.id)).toEqual(['c', 'b', 'a'])
  })

  test('excludes the currently playing sermon', () => {
    const result = selectHistoryPageEntries(
      [makeEntry('a', 1000), makeEntry('b', 2000), makeEntry('c', 3000)],
      'b',
    )

    expect(result.map(entry => entry.sermon?.id)).toEqual(['c', 'a'])
  })

  test('reacts to a track switch by excluding the new current sermon', () => {
    const entries = [makeEntry('a', 1000), makeEntry('b', 2000), makeEntry('c', 3000)]

    expect(selectHistoryPageEntries(entries, 'a').map(entry => entry.sermon?.id)).toEqual([
      'c',
      'b',
    ])
    expect(selectHistoryPageEntries(entries, 'c').map(entry => entry.sermon?.id)).toEqual([
      'b',
      'a',
    ])
  })

  test('keeps only the newest entry per sermon and drops entries without a sermon', () => {
    const withoutSermon: ListeningHistoryEntry = {
      ...makeEntry('x', 5000),
      playlist: { ...makeEntry('x', 5000).playlist, sermons: [] },
      sermon: undefined,
    }
    const result = selectHistoryPageEntries(
      [makeEntry('a', 1000), makeEntry('a', 4000), withoutSermon],
      'b',
    )

    expect(result).toHaveLength(1)
    expect(result[0]?.lastPlayedAt).toBe(4000)
  })
})
