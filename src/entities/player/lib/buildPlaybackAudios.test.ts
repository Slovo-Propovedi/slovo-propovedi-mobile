import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { buildPlaybackAudios } from './buildPlaybackAudios'

const SERMON: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: 'https://example.com/cover.jpg',
  artworkBlurhash: 'playlist-blurhash',
  description: '',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

describe('buildPlaybackAudios', () => {
  test('resolves the player artwork from the playlist when the sermon has none', () => {
    const { newAudio } = buildPlaybackAudios(SERMON, PLAYLIST)

    expect(newAudio).toMatchObject({
      artwork: PLAYLIST.artwork,
      artworkBlurhash: PLAYLIST.artworkBlurhash,
      audioUrl: SERMON.audioUrl,
      id: SERMON.id,
    })
  })

  test('keeps the sermon own artwork in the history snapshot', () => {
    const { historyAudio } = buildPlaybackAudios(SERMON, PLAYLIST)

    expect(historyAudio.artwork).toBeNull()
    expect(historyAudio.artworkBlurhash).toBeNull()
  })

  test('prefers the sermon own artwork and blurhash over the playlist ones', () => {
    const ownArtwork: AudioPlayerData = {
      ...SERMON,
      artwork: 'https://example.com/own.jpg',
      artworkBlurhash: 'own-blurhash',
    }

    const { historyAudio, newAudio } = buildPlaybackAudios(ownArtwork, PLAYLIST)

    expect(newAudio).toMatchObject({
      artwork: ownArtwork.artwork,
      artworkBlurhash: ownArtwork.artworkBlurhash,
    })
    expect(historyAudio.artworkBlurhash).toBe(ownArtwork.artworkBlurhash)
  })
})
