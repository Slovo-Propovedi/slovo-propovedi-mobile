import { coversMocks, preachersMocks, sectionsMocks } from 'shared/api/generated'
import { mapSectionEntityToSectionData, normalizeItemsRows } from './mapSectionEntityToSectionData'
import { mapSectionPlaylistToPlaylistData } from './mapSectionPlaylistToPlaylistData'

const MISSING_SERMON = 'faker must return at least one sermon'

const createSectionEntity = (itemsRows: null | number) =>
  sectionsMocks.getSectionControllerFindOneResponseMock({ itemsRows })

describe('mapSectionEntityToSectionData', () => {
  describe('itemsRows normalization', () => {
    test('clamps zero to a single row', () => {
      expect(mapSectionEntityToSectionData(createSectionEntity(0)).itemsRows).toBe(1)
    })

    test('clamps negative values to a single row', () => {
      expect(mapSectionEntityToSectionData(createSectionEntity(-4)).itemsRows).toBe(1)
    })

    test('floors fractional values', () => {
      expect(mapSectionEntityToSectionData(createSectionEntity(2.7)).itemsRows).toBe(2)
    })

    test('maps null to undefined so the Slider default of 1 applies', () => {
      expect(mapSectionEntityToSectionData(createSectionEntity(null)).itemsRows).toBeUndefined()
    })

    test('keeps an absent itemsRows as undefined', () => {
      expect(normalizeItemsRows(undefined)).toBeUndefined()
    })
  })
})

describe('mapSectionPlaylistToPlaylistData', () => {
  test('maps the nested cover colors and blurhash into the playlist', () => {
    const blurhash = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    playlist.cover = {
      ...coversMocks.getCoversControllerCreateResponseMock(),
      blurhash,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    }

    expect(mapSectionPlaylistToPlaylistData(playlist).cover).toEqual({
      blurhash,
      bottomColor: '#112233',
      imageHeight: 768,
      imageWidth: 1024,
      primaryColor: '#445566',
    })
  })

  test('projects nested sermon duration into durationSeconds', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    sermon.duration = 900

    expect(mapSectionPlaylistToPlaylistData(playlist).sermons[0]?.durationSeconds).toBe(900)
  })

  test('maps the playlist durationSeconds aggregate from the server', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    playlist.durationSeconds = 5400
    playlist.sermons = [{ ...sermon, duration: 900 }]

    expect(mapSectionPlaylistToPlaylistData(playlist).durationSeconds).toBe(5400)
  })

  test('keeps a null playlist durationSeconds even when sermons have durations', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    playlist.durationSeconds = null
    playlist.sermons = [{ ...sermon, duration: 900 }]

    expect(mapSectionPlaylistToPlaylistData(playlist).durationSeconds).toBeNull()
  })

  test('maps the playlist preachers aggregate and preserves a null avatar', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    const john = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: 'Pastor John',
    })
    const paul = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: 'https://example.org/paul.jpg',
      name: 'Pastor Paul',
    })
    playlist.preachers = [john, paul]
    playlist.sermons = [{ ...sermon, preachers: [] }]

    expect(mapSectionPlaylistToPlaylistData(playlist).preachers).toEqual([
      { avatar: null, id: john.id, name: 'Pastor John' },
      { avatar: 'https://example.org/paul.jpg', id: paul.id, name: 'Pastor Paul' },
    ])
  })

  test('tolerates a legacy playlist shape without aggregates', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    playlist.sermons = []
    Reflect.deleteProperty(playlist, 'durationSeconds')
    Reflect.deleteProperty(playlist, 'preachers')

    const mapped = mapSectionPlaylistToPlaylistData(playlist)

    expect(mapped.durationSeconds).toBeNull()
    expect(mapped.preachers).toEqual([])
  })
})
