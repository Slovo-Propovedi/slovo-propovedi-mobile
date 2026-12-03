import { createCtx } from '@reatom/framework'
import { type PlaylistData } from './lib/playlistDataSchema'
import { playlistHandoffAtom, rememberPlaylistHandoff } from './playlistHandoff'

const makePlaylist = (id: string, sermonCount = 1): PlaylistData => ({
  artwork: null,
  description: '',
  id,
  sermons: Array.from({ length: sermonCount }, (_, index) => ({
    artist: 'Пастор',
    artwork: null,
    id: `${id}-sermon-${index}`,
    title: `Проповедь ${index}`,
  })),
  title: id,
})

const rememberAll = (ctx: ReturnType<typeof createCtx>, ids: string[]) => {
  for (const id of ids) rememberPlaylistHandoff(ctx, makePlaylist(id))
}

describe('playlist handoff', () => {
  test('keeps at most eight playlists and evicts the oldest', () => {
    const ctx = createCtx()
    rememberAll(ctx, ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9'])

    expect(Object.keys(ctx.get(playlistHandoffAtom))).toEqual([
      'p2',
      'p3',
      'p4',
      'p5',
      'p6',
      'p7',
      'p8',
      'p9',
    ])
  })

  test('treats a re-navigated playlist as the newest entry', () => {
    const ctx = createCtx()
    rememberAll(ctx, ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'])
    rememberAll(ctx, ['p1', 'p9'])

    const ids = Object.keys(ctx.get(playlistHandoffAtom))

    expect(ids).not.toContain('p2')
    expect(ids).toContain('p1')
    expect(ids).toContain('p9')
  })

  test('refuses an empty-sermon stub instead of overwriting a full snapshot', () => {
    const ctx = createCtx()
    const full = makePlaylist('p1')
    rememberPlaylistHandoff(ctx, full)
    rememberPlaylistHandoff(ctx, makePlaylist('p1', 0))

    expect(ctx.get(playlistHandoffAtom).p1).toBe(full)

    rememberPlaylistHandoff(ctx, makePlaylist('stub', 0))
    expect(ctx.get(playlistHandoffAtom).stub).toBeUndefined()
  })
})
