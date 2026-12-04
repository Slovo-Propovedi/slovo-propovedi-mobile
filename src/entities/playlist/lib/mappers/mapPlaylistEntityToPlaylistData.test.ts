import { coversMocks, playlistsMocks } from 'shared/api/generated'
import { mapPlaylistEntityToPlaylistData } from './mapPlaylistEntityToPlaylistData'

describe('mapPlaylistEntityToPlaylistData', () => {
  test('normalizes empty-string artwork to null', () => {
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock({ artwork: '' })

    expect(mapPlaylistEntityToPlaylistData(entity).artwork).toBeNull()
  })

  test('keeps a non-empty artwork url', () => {
    const artwork = 'https://example.org/playlist.jpg'
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock({ artwork })

    expect(mapPlaylistEntityToPlaylistData(entity).artwork).toBe(artwork)
  })

  test('maps the nested cover colors and blurhash', () => {
    const blurhash = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock()
    entity.cover = {
      ...coversMocks.getCoversControllerCreateResponseMock(),
      blurhash,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    }

    expect(mapPlaylistEntityToPlaylistData(entity).cover).toEqual({
      blurhash,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    })
  })

  test('maps the nested sermon cover', () => {
    const blurhash = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock()
    entity.sermons[0].cover = {
      ...coversMocks.getCoversControllerCreateResponseMock(),
      blurhash,
    }

    expect(mapPlaylistEntityToPlaylistData(entity).sermons[0].cover?.blurhash).toBe(blurhash)
  })

  test('maps a missing cover to null', () => {
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock()
    entity.cover = null

    expect(mapPlaylistEntityToPlaylistData(entity).cover).toBeNull()
  })
})
