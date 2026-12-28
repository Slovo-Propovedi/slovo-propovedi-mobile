import { type APITypes } from 'shared/api'
import { coversMocks, preachersMocks } from 'shared/api/generated'
import { initialFormValues, type SermonFormValues } from './sermonFormInitialValues'
import { buildCreateSermonDto, buildUpdateSermonDto } from './sermonFormPayload'
import { applyChapterEndChange, isRangeMode, resolveVerse, verseError } from './sermonFormState'
import { togglePreacherSelection } from './sermonPreacherBinding'

const baseValues = (overrides: Partial<SermonFormValues> = {}): SermonFormValues => ({
  ...initialFormValues(null),
  ...overrides,
})

const AVATAR_URL = 'https://cdn.test/avatar.png'

const preacher = (overrides: Partial<APITypes.PreacherEntity> = {}): APITypes.PreacherEntity =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: AVATAR_URL,
    id: 'p1',
    name: 'Иоанн',
    ...overrides,
  })

const entity = (overrides: Partial<APITypes.SermonEntity> = {}): APITypes.SermonEntity => ({
  artist: 'Иоанн',
  artwork: 'cover',
  audioUrl: null,
  book: 'Иоанна',
  chapter: 3,
  cover: null,
  createdAt: '2024-01-01T00:00:00Z',
  description: 'Описание',
  duration: null,
  id: 's1',
  playlists: [],
  preachers: [],
  textFileUrl: null,
  title: 'Сила веры',
  verse: 16,
  youtubeUrl: null,
  ...overrides,
})

describe('initialFormValues', () => {
  test('maps a sermon entity into form fields', () => {
    const values = initialFormValues(entity())

    expect(values.title).toBe('Сила веры')
    expect(values.chapterStart).toBe('3')
    expect(values.chapterEnd).toBe('')
    expect(values.verseText).toBe('16')
  })

  test('prefills the verse pair for a chapter range with a verse range', () => {
    const values = initialFormValues(entity({ chapter: [3, 4], verse: [16, 18] }))

    expect(values.chapterStart).toBe('3')
    expect(values.chapterEnd).toBe('4')
    expect(values.verseStart).toBe('16')
    expect(values.verseEnd).toBe('18')
    expect(values.verseText).toBe('')
  })

  test('prefills coverId from the nested cover', () => {
    const cover = coversMocks.getCoversControllerCreateResponseMock({ id: 'cover-1' })

    expect(initialFormValues(entity({ cover })).coverId).toBe('cover-1')
    expect(initialFormValues(entity()).coverId).toBeNull()
  })

  test('prefills duration from the entity', () => {
    expect(initialFormValues(entity({ duration: 245 })).durationSeconds).toBe(245)
    expect(initialFormValues(entity({ duration: null })).durationSeconds).toBeNull()
  })

  test('prefills selected preachers from the entity and leaves the picker untouched', () => {
    const withAvatar = preacher({ avatar: AVATAR_URL, id: 'p1', name: 'Иоанн' })
    const withoutAvatar = preacher({ avatar: null, id: 'p2', name: 'Павел' })

    const values = initialFormValues(entity({ preachers: [withAvatar, withoutAvatar] }))

    expect(values.selectedPreachers).toEqual([
      { avatar: AVATAR_URL, id: 'p1', name: 'Иоанн' },
      { avatar: null, id: 'p2', name: 'Павел' },
    ])
    expect(values.preachersTouched).toBe(false)
    expect(initialFormValues(null).selectedPreachers).toEqual([])
    expect(initialFormValues(null).preachersTouched).toBe(false)
  })
})

describe('togglePreacherSelection', () => {
  test('adds an unselected preacher and marks the picker touched', () => {
    const next = togglePreacherSelection(baseValues(), preacher())

    expect(next.selectedPreachers).toEqual([{ avatar: AVATAR_URL, id: 'p1', name: 'Иоанн' }])
    expect(next.preachersTouched).toBe(true)
  })

  test('removes an already selected preacher and keeps the picker touched', () => {
    const first = preacher({ id: 'p1' })
    const second = preacher({ id: 'p2' })
    const next = togglePreacherSelection(
      baseValues({ preachersTouched: true, selectedPreachers: [first, second] }),
      first,
    )

    expect(next.selectedPreachers).toEqual([second])
    expect(next.preachersTouched).toBe(true)
  })

  test('clears the selection when the last selected preacher is removed', () => {
    const only = preacher({ id: 'p1' })
    const next = togglePreacherSelection(
      baseValues({ preachersTouched: true, selectedPreachers: [only] }),
      only,
    )

    expect(next.selectedPreachers).toEqual([])
    expect(next.preachersTouched).toBe(true)
  })
})

describe('resolveVerse', () => {
  test('range mode with an empty pair clears the field', () => {
    expect(resolveVerse(baseValues({ chapterEnd: '4' }))).toBeNull()
  })

  test('range mode with a full pair yields a tuple', () => {
    const values = baseValues({ chapterEnd: '4', verseEnd: '18', verseStart: '16' })

    expect(resolveVerse(values)).toEqual([16, 18])
  })

  test('range mode with a half-filled pair is invalid', () => {
    expect(resolveVerse(baseValues({ chapterEnd: '4', verseStart: '16' }))).toBeUndefined()
  })

  test('plain mode parses the free text', () => {
    expect(resolveVerse(baseValues({ verseText: '16–18' }))).toEqual([16, 18])
  })

  test('plain mode with empty text clears the field', () => {
    expect(resolveVerse(baseValues({ verseText: '' }))).toBeNull()
  })
})

describe('verseError', () => {
  test('flags a half-filled range pair', () => {
    expect(verseError(baseValues({ chapterEnd: '4', verseStart: '16' }))).not.toBe('')
  })

  test('is silent for a valid plain text', () => {
    expect(verseError(baseValues({ verseText: '16, 18–20' }))).toBe('')
  })

  test('flags an invalid plain text', () => {
    expect(verseError(baseValues({ verseText: 'abc' }))).not.toBe('')
  })
})

describe('applyChapterEndChange', () => {
  test('entering range mode moves a range from text into the pair', () => {
    const next = applyChapterEndChange(baseValues({ verseText: '16–18' }), '4')

    expect(isRangeMode(next)).toBe(true)
    expect(next.verseStart).toBe('16')
    expect(next.verseEnd).toBe('18')
  })

  test('entering range mode moves a single verse into the start only', () => {
    const next = applyChapterEndChange(baseValues({ verseText: '16' }), '4')

    expect(next.verseStart).toBe('16')
    expect(next.verseEnd).toBe('')
  })

  test('leaving range mode serializes the completed pair back to text', () => {
    const next = applyChapterEndChange(
      baseValues({ chapterEnd: '4', verseEnd: '18', verseStart: '16' }),
      '',
    )

    expect(next.verseText).toBe('16–18')
  })

  test('leaving range mode is blocked while the pair is half-filled', () => {
    const next = applyChapterEndChange(baseValues({ chapterEnd: '4', verseStart: '16' }), '')

    expect(next.chapterEnd).toBe('4')
  })
})

describe('buildCreateSermonDto', () => {
  test('clears nullable fields to null and always sends the playlists array', () => {
    const dto = buildCreateSermonDto(
      baseValues({ artist: ' Иоанн ', title: ' Сила веры ', verseText: '16' }),
    )

    expect(dto).toEqual({
      artist: 'Иоанн',
      artwork: '',
      audioUrl: null,
      book: null,
      chapter: null,
      coverId: null,
      description: null,
      duration: undefined,
      playlistsIds: [],
      textFileUrl: null,
      title: 'Сила веры',
      verse: 16,
      youtubeUrl: null,
    })
  })

  test('trims surrounding whitespace but keeps inner spaces of free text', () => {
    const dto = buildCreateSermonDto(
      baseValues({ description: '  Сила  веры  ', title: '  Сила веры  ' }),
    )

    expect(dto.title).toBe('Сила веры')
    expect(dto.description).toBe('Сила  веры')
  })

  test('sends a whitespace-only description as null', () => {
    expect(buildCreateSermonDto(baseValues({ description: '   ' })).description).toBeNull()
  })

  test('sends the attached coverId', () => {
    const dto = buildCreateSermonDto(baseValues({ coverId: 'cover-1' }))

    expect(dto.coverId).toBe('cover-1')
  })

  test('keeps chapter and verse when filled', () => {
    const dto = buildCreateSermonDto(
      baseValues({ chapterEnd: '4', chapterStart: '3', verseEnd: '18', verseStart: '16' }),
    )

    expect(dto.chapter).toEqual([3, 4])
    expect(dto.verse).toEqual([16, 18])
  })

  test('sends the known duration and omits it when unknown', () => {
    expect(buildCreateSermonDto(baseValues({ durationSeconds: 245 })).duration).toBe(245)
    expect(buildCreateSermonDto(baseValues({ durationSeconds: null })).duration).toBeUndefined()
  })

  test('sends selected preacher ids when the picker was touched', () => {
    const dto = buildCreateSermonDto(
      baseValues({
        preachersTouched: true,
        selectedPreachers: [preacher({ id: 'p1' }), preacher({ id: 'p2' })],
      }),
    )

    expect(dto.preacherIds).toEqual(['p1', 'p2'])
  })

  test('omits preacherIds when the picker was untouched', () => {
    const dto = buildCreateSermonDto(baseValues())

    expect(dto).not.toHaveProperty('preacherIds')
  })
})

describe('buildUpdateSermonDto', () => {
  test('mirrors the create DTO shape', () => {
    const dto = buildUpdateSermonDto(baseValues({ title: 'Сила веры' }))

    expect(dto.playlistsIds).toEqual([])
    expect(dto.book).toBeNull()
    expect(dto).not.toHaveProperty('preacherIds')
  })

  test('omits preacherIds for an untouched prefilled selection', () => {
    const dto = buildUpdateSermonDto(baseValues({ selectedPreachers: [preacher({ id: 'p1' })] }))

    expect(dto).not.toHaveProperty('preacherIds')
  })

  test('sends selected preacher ids when the picker was touched', () => {
    const dto = buildUpdateSermonDto(
      baseValues({
        preachersTouched: true,
        selectedPreachers: [preacher({ id: 'p1' }), preacher({ id: 'p2' })],
      }),
    )

    expect(dto.preacherIds).toEqual(['p1', 'p2'])
  })

  test('sends an empty preacherIds array when the selection was cleared', () => {
    const dto = buildUpdateSermonDto(baseValues({ preachersTouched: true, selectedPreachers: [] }))

    expect(dto.preacherIds).toEqual([])
  })

  test('sends the attached coverId', () => {
    expect(buildUpdateSermonDto(baseValues({ coverId: 'cover-2' })).coverId).toBe('cover-2')
  })

  test('sends the known duration and omits it when unknown', () => {
    expect(buildUpdateSermonDto(baseValues({ durationSeconds: 245 })).duration).toBe(245)
    expect(buildUpdateSermonDto(baseValues({ durationSeconds: null })).duration).toBeUndefined()
  })
})
