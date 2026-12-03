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

  test('maps the nested cover colors', () => {
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock()
    entity.cover = {
      ...coversMocks.getCoversControllerCreateResponseMock(),
      bottomColor: '#112233',
      primaryColor: '#445566',
    }

    expect(mapPlaylistEntityToPlaylistData(entity).cover).toEqual({
      bottomColor: '#112233',
      primaryColor: '#445566',
    })
  })

  test('maps a missing cover to null', () => {
    const entity = playlistsMocks.getPlaylistControllerCreateResponseMock()
    entity.cover = null

    expect(mapPlaylistEntityToPlaylistData(entity).cover).toBeNull()
  })
})
