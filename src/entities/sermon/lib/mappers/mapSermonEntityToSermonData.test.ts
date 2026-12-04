import { coversMocks, sermonsMocks } from 'shared/api/generated'
import { mapSermonEntityToSermonData } from './mapSermonEntityToSermonData'

describe('mapSermonEntityToSermonData', () => {
  test('normalizes empty-string artwork to null', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ artwork: '' })

    expect(mapSermonEntityToSermonData(entity).artwork).toBeNull()
  })

  test('keeps a non-empty artwork url', () => {
    const artwork = 'https://example.org/sermon.jpg'
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ artwork })

    expect(mapSermonEntityToSermonData(entity).artwork).toBe(artwork)
  })

  test('maps the nested cover blurhash', () => {
    const blurhash = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock()
    entity.cover = {
      ...coversMocks.getCoversControllerFindOneResponseMock(),
      blurhash,
      imageHeight: null,
      imageWidth: null,
    }

    expect(mapSermonEntityToSermonData(entity).cover).toEqual({
      blurhash,
      bottomColor: entity.cover.bottomColor,
      imageHeight: null,
      imageWidth: null,
      primaryColor: entity.cover.primaryColor,
    })
  })

  test('maps a missing cover to null', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock()
    entity.cover = null

    expect(mapSermonEntityToSermonData(entity).cover).toBeNull()
  })
})
