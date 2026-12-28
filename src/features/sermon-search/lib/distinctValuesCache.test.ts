import AsyncStorage from '@react-native-async-storage/async-storage'
import { preachersMocks } from 'shared/api/generated'
import { CACHED_DISTINCT_VALUES } from 'shared/config'
import { getCachedDistinctValues, setCachedDistinctValues } from './distinctValuesCache'

const PREACHER = preachersMocks.getPreacherControllerFindOneResponseMock({
  avatar: null,
  name: 'Иван',
})
const VALUES = { artists: ['Иван'], books: ['Матфея'], preachers: [PREACHER] }

describe('distinctValuesCache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('returns undefined when nothing is cached', async () => {
    const result = await getCachedDistinctValues()

    expect(result).toBeUndefined()
  })

  test('writes values under the cache key', async () => {
    const setItemSpy = jest.spyOn(AsyncStorage, 'setItem')

    await setCachedDistinctValues(VALUES)

    expect(setItemSpy).toHaveBeenCalledWith(CACHED_DISTINCT_VALUES, JSON.stringify(VALUES))
  })

  test('returns cached values', async () => {
    await setCachedDistinctValues(VALUES)

    const result = await getCachedDistinctValues()

    expect(result).toEqual(VALUES)
  })

  test('returns undefined for invalid cached data', async () => {
    await AsyncStorage.setItem(CACHED_DISTINCT_VALUES, JSON.stringify({ artists: 'not-array' }))

    const result = await getCachedDistinctValues()

    expect(result).toBeUndefined()
  })

  test('returns undefined for legacy cached data without preacher hints', async () => {
    await AsyncStorage.setItem(
      CACHED_DISTINCT_VALUES,
      JSON.stringify({ artists: ['Иван'], books: ['Матфея'] }),
    )

    const result = await getCachedDistinctValues()

    expect(result).toBeUndefined()
  })
})
