import { coversMocks } from 'shared/api/generated'
import { mapCoverToCoverData } from './mapCoverToCoverData'

const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'

describe('mapCoverToCoverData', () => {
  test('carries the blurhash alongside the colors', () => {
    const cover = coversMocks.getCoversControllerFindOneResponseMock({
      blurhash: BLURHASH,
      bottomColor: '#112233',
      primaryColor: '#445566',
    })

    expect(mapCoverToCoverData(cover)).toEqual({
      blurhash: BLURHASH,
      bottomColor: '#112233',
      primaryColor: '#445566',
    })
  })

  test('normalizes a missing blurhash to null', () => {
    const cover = coversMocks.getCoversControllerFindOneResponseMock({
      blurhash: null,
      bottomColor: '#112233',
      primaryColor: '#445566',
    })

    expect(mapCoverToCoverData(cover)?.blurhash).toBeNull()
  })

  test('maps a missing cover to null', () => {
    expect(mapCoverToCoverData(null)).toBeNull()
  })
})
