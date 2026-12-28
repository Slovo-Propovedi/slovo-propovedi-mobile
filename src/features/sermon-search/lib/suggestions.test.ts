import { preachersMocks } from 'shared/api/generated'
import { getSuggestions } from './suggestions'

const makePreacher = (name: string, avatar: null | string = null) =>
  preachersMocks.getPreacherControllerFindOneResponseMock({ avatar, name })

const IVAN = makePreacher('Иван Златоуст', 'https://example.com/ivan.png')
const IOANN = makePreacher('Иоанн Кронштадтский')
const PETR = makePreacher('Пётр')
const PREACHERS = [IVAN, IOANN, PETR]
const BOOKS = ['Матфея', 'Иоанна', 'Бытие']

const suggestionOf = (preacher: ReturnType<typeof makePreacher>) => ({
  avatar: preacher.avatar,
  category: 'preacher' as const,
  id: preacher.id,
  value: preacher.name,
})

describe('getSuggestions', () => {
  test('returns an empty list for an empty query', () => {
    expect(getSuggestions(PREACHERS, BOOKS, '   ', 8)).toEqual([])
  })

  test('matches case-insensitively and keeps the hint avatar and id', () => {
    const suggestions = getSuggestions([IVAN], ['Матфея'], 'ИВАН', 8)

    expect(suggestions).toEqual([suggestionOf(IVAN)])
  })

  test('ranks startsWith matches above contains matches', () => {
    const anna = makePreacher('Анна')
    const ioann = makePreacher('Иоанн')
    const suggestions = getSuggestions([ioann, anna], [], 'анн', 8)

    expect(suggestions).toEqual([suggestionOf(anna), suggestionOf(ioann)])
  })

  test('limits the number of suggestions', () => {
    const suggestions = getSuggestions(
      [makePreacher('Иван 1'), makePreacher('Иван 2'), makePreacher('Иван 3')],
      [],
      'иван',
      2,
    )

    expect(suggestions).toHaveLength(2)
  })

  test('returns an empty list when nothing matches', () => {
    expect(getSuggestions(PREACHERS, BOOKS, 'zzz', 8)).toEqual([])
  })

  test('combines preacher hints and books', () => {
    const suggestions = getSuggestions([IVAN], ['Иоанна'], 'и', 8)

    expect(suggestions).toEqual([suggestionOf(IVAN), { category: 'book', value: 'Иоанна' }])
  })

  test('places preacher hints before books when ranks are equal', () => {
    const ioann = makePreacher('Иоанн')
    const suggestions = getSuggestions([ioann], ['Ивана'], 'и', 8)

    expect(suggestions).toEqual([suggestionOf(ioann), { category: 'book', value: 'Ивана' }])
  })
})
