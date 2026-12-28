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

  test('derive playlist durationSeconds and preachers from its sermons', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    const preacher = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: 'Pastor John',
    })
    playlist.sermons = [{ ...sermon, duration: 900, preachers: [preacher] }]

    const mapped = mapSectionPlaylistToPlaylistData(playlist)

    expect(mapped.durationSeconds).toBe(900)
    expect(mapped.preachers).toEqual([{ avatar: null, id: preacher.id, name: 'Pastor John' }])
  })

  test('nulls playlist durationSeconds when any sermon duration is unknown', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    playlist.sermons = [
      { ...sermon, duration: 900 },
      { ...sermon, duration: null, id: `${sermon.id}-2` },
    ]

    expect(mapSectionPlaylistToPlaylistData(playlist).durationSeconds).toBeNull()
  })

  test('deduplicates playlist preachers by id across sermons', () => {
    const playlist = sectionsMocks.getSectionControllerFindOneResponseMock().playlists[0]
    const sermon = playlist.sermons[0]
    if (!sermon) throw new Error(MISSING_SERMON)
    const preacher = preachersMocks.getPreacherControllerFindOneResponseMock({ avatar: null })
    playlist.sermons = [
      { ...sermon, preachers: [preacher] },
      { ...sermon, id: `${sermon.id}-2`, preachers: [preacher] },
    ]

    expect(mapSectionPlaylistToPlaylistData(playlist).preachers).toEqual([
      { avatar: null, id: preacher.id, name: preacher.name },
    ])
  })
})
