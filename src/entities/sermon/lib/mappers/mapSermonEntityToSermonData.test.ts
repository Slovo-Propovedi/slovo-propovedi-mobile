import { coversMocks, preachersMocks, sermonsMocks } from 'shared/api/generated'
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

  test('projects a non-empty artworkBlurhash', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({
      artworkBlurhash: 'LKO2?wKcjK',
    })

    expect(mapSermonEntityToSermonData(entity).artworkBlurhash).toBe('LKO2?wKcjK')
  })

  test('normalizes empty-string artworkBlurhash to null', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ artworkBlurhash: '' })

    expect(mapSermonEntityToSermonData(entity).artworkBlurhash).toBeNull()
  })

  test('normalizes an absent artworkBlurhash to null', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ artworkBlurhash: null })

    expect(mapSermonEntityToSermonData(entity).artworkBlurhash).toBeNull()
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

  test('maps the sermon duration in seconds', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ duration: 1800 })

    expect(mapSermonEntityToSermonData(entity).durationSeconds).toBe(1800)
  })

  test('maps an unknown duration to null', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ duration: null })

    expect(mapSermonEntityToSermonData(entity).durationSeconds).toBeNull()
  })

  test('maps the sermon preachers, keeping null avatar', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock()
    const preacher = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: 'Pastor John',
    })
    entity.preachers = [preacher]

    expect(mapSermonEntityToSermonData(entity).preachers).toEqual([
      { avatar: null, id: preacher.id, name: 'Pastor John' },
    ])
  })

  test('maps empty preachers to an empty array', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock()
    entity.preachers = []

    expect(mapSermonEntityToSermonData(entity).preachers).toEqual([])
  })

  test('maps missing preachers to an empty array', () => {
    const entity = sermonsMocks.getSermonControllerFindOneResponseMock()
    Reflect.deleteProperty(entity, 'preachers')

    expect(mapSermonEntityToSermonData(entity).preachers).toEqual([])
  })
})
