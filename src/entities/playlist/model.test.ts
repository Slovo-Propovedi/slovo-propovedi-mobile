import { playlistDataSchema, playlistsArraySchema } from './lib/playlistDataSchema'

const validSermon = {
  artist: 'Pastor John',
  artwork: 'https://example.com/artwork.jpg',
  id: 'sermon-1',
  title: 'Grace of God',
}

const validPlaylist = {
  artwork: 'https://example.com/playlist.jpg',
  id: 'playlist-1',
  sermons: [validSermon],
  title: 'Sunday Sermons',
}

describe('playlistDataSchema', () => {
  test('parses valid playlist with required fields', () => {
    const result = playlistDataSchema.parse(validPlaylist)
    expect(result.id).toBe('playlist-1')
    expect(result.sermons).toHaveLength(1)
    expect(result.title).toBe('Sunday Sermons')
  })

  test('parses playlist with optional description and sections', () => {
    const playlist = {
      ...validPlaylist,
      description: 'Best sermons',
      sections: [{ itemsSize: 'large', transform: 'high' }],
    }
    const result = playlistDataSchema.parse(playlist)
    expect(result.description).toBe('Best sermons')
    expect(result.sections).toHaveLength(1)
  })

  test('parses playlist with empty sermons array', () => {
    const playlist = { ...validPlaylist, sermons: [] }
    const result = playlistDataSchema.parse(playlist)
    expect(result.sermons).toEqual([])
  })

  test('throws on missing required field: artwork', () => {
    const { artwork: _, ...rest } = validPlaylist
    expect(() => playlistDataSchema.parse(rest)).toThrow()
  })

  test('throws on missing required field: sermons', () => {
    const { sermons: _, ...rest } = validPlaylist
    expect(() => playlistDataSchema.parse(rest)).toThrow()
  })

  test('parses the nested cover colors, blurhash and original dimensions', () => {
    const result = playlistDataSchema.parse({
      ...validPlaylist,
      cover: {
        blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
        bottomColor: '#112233',
        imageHeight: 768,
        imageWidth: 1024,
        primaryColor: '#445566',
      },
    })

    expect(result.cover).toEqual({
      blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    })
  })

  test('keeps a legacy cover without a blurhash or dimensions valid', () => {
    const result = playlistDataSchema.parse({
      ...validPlaylist,
      cover: { bottomColor: '#112233', primaryColor: '#445566' },
    })

    expect(result.cover?.blurhash).toBeUndefined()
    expect(result.cover?.imageWidth).toBeUndefined()
    expect(result.cover?.imageHeight).toBeUndefined()
  })

  test('keeps legacy playlists without a cover valid', () => {
    const result = playlistDataSchema.parse(validPlaylist)

    expect(result.cover).toBeUndefined()
  })

  test('preserves sermon durationSeconds through schema parse', () => {
    const result = playlistDataSchema.parse({
      ...validPlaylist,
      sermons: [{ ...validSermon, durationSeconds: 1800 }],
    })

    expect(result.sermons[0]?.durationSeconds).toBe(1800)
  })

  test('parses server playlist aggregates: durationSeconds and preachers', () => {
    const preachers = [
      { avatar: 'https://example.com/john.jpg', id: 'preacher-1', name: 'Pastor John' },
      { avatar: null, id: 'preacher-2', name: 'Pastor Paul' },
    ]
    const result = playlistDataSchema.parse({
      ...validPlaylist,
      durationSeconds: 3600,
      preachers,
    })

    expect(result.durationSeconds).toBe(3600)
    expect(result.preachers).toEqual(preachers)
  })

  test('keeps a null durationSeconds aggregate on a server playlist', () => {
    const result = playlistDataSchema.parse({
      ...validPlaylist,
      durationSeconds: null,
      preachers: [],
    })

    expect(result.durationSeconds).toBeNull()
    expect(result.preachers).toEqual([])
  })

  test('keeps legacy playlists without aggregates valid', () => {
    const result = playlistDataSchema.parse(validPlaylist)

    expect(result.durationSeconds).toBeUndefined()
    expect(result.preachers).toBeUndefined()
  })
})

describe('playlistsArraySchema', () => {
  test('parses array of playlists', () => {
    const result = playlistsArraySchema.parse([validPlaylist])
    expect(result).toHaveLength(1)
  })

  test('throws on invalid item', () => {
    const invalid = [{ artwork: 'url', id: '1', title: 't' }]
    expect(() => playlistsArraySchema.parse(invalid)).toThrow()
  })
})
