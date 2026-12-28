import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import {
  buildCreatePreacherDto,
  buildUpdatePreacherDto,
  initialFormValues,
  type PreacherFormValues,
  preacherValidationError,
} from './preacherFormState'

const PREACHER_NAME = 'Иван Петров'
const AVATAR_URL = 'https://cdn.test/avatar.png'
const PADDED_NAME = `  ${PREACHER_NAME}  `

const buildPreacher = (overrides: Partial<APITypes.PreacherEntity> = {}): APITypes.PreacherEntity =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: AVATAR_URL,
    id: 'p1',
    name: PREACHER_NAME,
    ...overrides,
  })

const values = (overrides: Partial<PreacherFormValues> = {}): PreacherFormValues => ({
  artwork: '',
  cover: null,
  name: PREACHER_NAME,
  ...overrides,
})

describe('preacherFormState', () => {
  describe('initialFormValues', () => {
    test('prefills the name and avatar and leaves the cover untouched', () => {
      const initial = initialFormValues(buildPreacher())

      expect(initial.name).toBe(PREACHER_NAME)
      expect(initial.artwork).toBe(AVATAR_URL)
      expect(initial.coverId).toBeUndefined()
    })

    test('falls back to an empty form when there is no entity', () => {
      const initial = initialFormValues(null)

      expect(initial.name).toBe('')
      expect(initial.artwork).toBe('')
      expect(initial.cover).toBeNull()
      expect(initial.coverId).toBeUndefined()
    })
  })

  describe('buildCreatePreacherDto', () => {
    test('trims the name and sends a null cover when none was picked', () => {
      expect(buildCreatePreacherDto(values({ name: PADDED_NAME }))).toEqual({
        coverId: null,
        name: PREACHER_NAME,
      })
    })

    test('sends the picked coverId', () => {
      expect(buildCreatePreacherDto(values({ coverId: 'cover-1' }))).toEqual({
        coverId: 'cover-1',
        name: PREACHER_NAME,
      })
    })
  })

  describe('buildUpdatePreacherDto', () => {
    test('trims the name and omits an untouched coverId', () => {
      expect(buildUpdatePreacherDto(values({ name: PADDED_NAME }))).toEqual({
        name: PREACHER_NAME,
      })
    })

    test('sends the picked coverId', () => {
      expect(buildUpdatePreacherDto(values({ coverId: 'cover-1' }))).toEqual({
        coverId: 'cover-1',
        name: PREACHER_NAME,
      })
    })

    test('sends null when the avatar is cleared', () => {
      expect(buildUpdatePreacherDto(values({ coverId: null }))).toEqual({
        coverId: null,
        name: PREACHER_NAME,
      })
    })
  })

  describe('preacherValidationError', () => {
    test('accepts a name up to the server limit', () => {
      expect(preacherValidationError(values({ name: 'a'.repeat(200) }))).toBe('')
    })

    test('reports an overlong name', () => {
      expect(preacherValidationError(values({ name: 'a'.repeat(201) }))).toBe(
        'ФИО: не более 200 символов.',
      )
    })
  })
})
