import { hasInflightCacheDownloads, inflightCache, resetInflightCache } from './inflightCache'

const FIRST_AUDIO_URL = 'http://example.com/1.mp3'

describe('hasInflightCacheDownloads', () => {
  beforeEach(() => {
    resetInflightCache()
  })

  test('returns false when no downloads are in-flight', () => {
    expect(hasInflightCacheDownloads()).toBe(false)
  })

  test('returns true when at least one download is in-flight', () => {
    inflightCache.set(FIRST_AUDIO_URL, {
      callbacks: new Set(),
      emit: () => {},
      lastValue: 0,
      promise: Promise.resolve(FIRST_AUDIO_URL),
    })

    expect(hasInflightCacheDownloads()).toBe(true)
  })

  test('returns false after the in-flight download is removed', () => {
    inflightCache.set(FIRST_AUDIO_URL, {
      callbacks: new Set(),
      emit: () => {},
      lastValue: 0,
      promise: Promise.resolve(FIRST_AUDIO_URL),
    })
    inflightCache.delete(FIRST_AUDIO_URL)

    expect(hasInflightCacheDownloads()).toBe(false)
  })
})
