import { coversMocks, playlistsMocks } from 'shared/api/generated'
import {
  buildCreatePlaylistDto,
  buildUpdatePlaylistDto,
  initialFormValues,
  parsePublishSermonsParam,
  type PlaylistFormValues,
} from './playlistFormState'

const BASE_VALUES: PlaylistFormValues = {
  artwork: '  https://cdn.example/cover.jpg  ',
  cover: null,
  coverId: null,
  description: '',
  selectedSectionIds: [],
  selectedSermonIds: [],
  title: '  Воскресные проповеди  ',
}

describe('playlistFormState', () => {
  describe('initialFormValues', () => {
    test('derives relation ids from the initial entity', () => {
      const initial = playlistsMocks.getPlaylistControllerFindOneResponseMock({
        description: 'Описание',
        title: 'Плейлист',
      })
      initial.sections = [
        {
          description: null,
          id: 's1',
          itemsRows: null,
          itemsSize: 'middle',
          playlists: [],
          position: 0,
          title: 'Раздел',
          transform: 'high',
        },
      ]
      initial.sermons = [initial.sermons[0]]
      initial.cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-1' })

      const values = initialFormValues(initial)

      expect(values.title).toEqual('Плейлист')
      expect(values.description).toEqual('Описание')
      expect(values.coverId).toEqual('cover-1')
      expect(values.cover).toEqual(initial.cover)
      expect(values.selectedSectionIds).toEqual(['s1'])
      expect(values.selectedSermonIds).toEqual([initial.sermons[0].id])
    })

    test('falls back to defaults when there is no entity', () => {
      const values = initialFormValues(null)

      expect(values).toEqual({
        artwork: '',
        cover: null,
        coverId: null,
        description: '',
        selectedSectionIds: [],
        selectedSermonIds: [],
        title: '',
      })
    })
  })

  describe('buildCreatePlaylistDto', () => {
    test('trims the title, trims artwork and sends a cleared description as null', () => {
      const dto = buildCreatePlaylistDto(BASE_VALUES)

      expect(dto.title).toEqual('Воскресные проповеди')
      expect(dto.artwork).toEqual('https://cdn.example/cover.jpg')
      expect(dto.description).toBeNull()
    })

    test('sends a whitespace-only description as null', () => {
      expect(buildCreatePlaylistDto({ ...BASE_VALUES, description: '   ' }).description).toBeNull()
    })

    test('sends the attached coverId', () => {
      const dto = buildCreatePlaylistDto({ ...BASE_VALUES, coverId: 'cover-1' })

      expect(dto.coverId).toEqual('cover-1')
    })
  })

  describe('buildUpdatePlaylistDto', () => {
    test('always sends the relation arrays (empty arrays clear them)', () => {
      const dto = buildUpdatePlaylistDto(BASE_VALUES)

      expect(dto.sermonsIds).toEqual([])
      expect(dto.sectionsIds).toEqual([])
    })

    test('sends the selected sermon and section ids', () => {
      const dto = buildUpdatePlaylistDto({
        ...BASE_VALUES,
        selectedSectionIds: ['s2', 's1'],
        selectedSermonIds: ['m2', 'm1'],
      })

      expect(dto.sermonsIds).toEqual(['m2', 'm1'])
      expect(dto.sectionsIds).toEqual(['s2', 's1'])
    })

    test('sends the attached coverId', () => {
      expect(buildUpdatePlaylistDto({ ...BASE_VALUES, coverId: 'cover-2' }).coverId).toEqual(
        'cover-2',
      )
    })
  })

  describe('parsePublishSermonsParam', () => {
    test('extracts ids and renderable snapshots from the JSON payload', () => {
      const raw = JSON.stringify([
        { artist: 'A1', artwork: null, id: 's1', title: 'S1' },
        { id: 's2' },
      ])

      const parsed = parsePublishSermonsParam(raw)

      expect(parsed.ids).toEqual(['s1', 's2'])
      expect(parsed.sermons).toEqual([{ artist: 'A1', artwork: null, id: 's1', title: 'S1' }])
    })

    test('uses the first value when the parameter is an array', () => {
      const raw = JSON.stringify([{ artist: 'A', artwork: null, id: 's1', title: 'S' }])

      const parsed = parsePublishSermonsParam([raw, 'ignored'])

      expect(parsed.ids).toEqual(['s1'])
    })

    test('degrades to an empty result for malformed JSON', () => {
      expect(parsePublishSermonsParam('not-json')).toEqual({ ids: [], sermons: [] })
      expect(parsePublishSermonsParam(undefined)).toEqual({ ids: [], sermons: [] })
    })
  })
})
