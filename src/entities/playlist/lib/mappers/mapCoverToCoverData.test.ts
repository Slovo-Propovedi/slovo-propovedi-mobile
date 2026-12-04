import { coversMocks } from 'shared/api/generated'
import { mapCoverToCoverData } from './mapCoverToCoverData'

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'

describe('mapCoverToCoverData', () => {
  test('carries the blurhash and original dimensions alongside the colors', () => {
    const cover = coversMocks.getCoversControllerFindOneResponseMock({
      blurhash: BLURHASH,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    })

    expect(mapCoverToCoverData(cover)).toEqual({
      blurhash: BLURHASH,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    })
  })

  test('normalizes missing blurhash and dimensions to null', () => {
    const cover = coversMocks.getCoversControllerFindOneResponseMock({
      blurhash: null,
      bottomColor: '#112233',
      imageHeight: null,
      imageWidth: null,
      primaryColor: '#445566',
    })

    expect(mapCoverToCoverData(cover)).toEqual({
      blurhash: null,
      bottomColor: '#112233',
      imageHeight: null,
      imageWidth: null,
      primaryColor: '#445566',
    })
  })

  test('maps a missing cover to null', () => {
    expect(mapCoverToCoverData(null)).toBeNull()
  })
})
