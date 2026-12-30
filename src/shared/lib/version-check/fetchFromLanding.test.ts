import axios from 'axios'
import { ENV } from '../../config/env'
import { fetchFromLanding } from './fetchFromLanding'
import { type LatestReleaseInfo } from './types'

jest.mock('axios')

const mockedAxios = axios as jest.Mocked<typeof axios>

const LANDING_URL = ENV.landingUrl
const LATEST_JSON_URL = `${LANDING_URL}/apk/latest.json`
const VERSION = '0.44.0'
const PHONE_ZIP_URL = `${LANDING_URL}/apk/slovo-propovedi-v${VERSION}.zip`
const TV_ZIP_URL = `${LANDING_URL}/apk/slovo-propovedi-tv-v${VERSION}.zip`
const SUMS_URL = `${LANDING_URL}/apk/SHA256SUMS.txt`

const validPayload = {
  date: '2026-12-30T00:00:00Z',
  downloadUrl: `/apk/slovo-propovedi-v${VERSION}.apk`,
  filename: `Slovo.Propovedi v${VERSION}.apk`,
  sha256: 'a'.repeat(64),
  size: 1024,
  sourceUrl: 'https://git.lightnode.ru/example',
  version: VERSION,
}

const tvPayload = {
  date: '2026-12-30T00:00:00Z',
  downloadUrl: `/apk/slovo-propovedi-tv-v${VERSION}.apk`,
  filename: `Slovo.Propovedi TV v${VERSION}.apk`,
  sha256: 'b'.repeat(64),
  size: 2048,
}

const makeExpectedRelease = (zipDownloadUrl: null | string = PHONE_ZIP_URL): LatestReleaseInfo => ({
  body: '',
  htmlUrl: LANDING_URL,
  name: VERSION,
  publishedAt: '',
  sha256SumsDownloadUrl: SUMS_URL,
  tagName: `v${VERSION}`,
  version: VERSION,
  zipDownloadUrl,
})

describe('fetchFromLanding', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('returns the phone release from the landing latest.json', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: validPayload })

    const result = await fetchFromLanding(false)

    expect(result).toEqual(makeExpectedRelease())
    expect(mockedAxios.get).toHaveBeenCalledTimes(1)
    expect(mockedAxios.get).toHaveBeenCalledWith(LATEST_JSON_URL, { timeout: 10000 })
  })

  test('returns the TV zip URL when the TV artifact is published', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { ...validPayload, tv: tvPayload } })

    const result = await fetchFromLanding(true)

    expect(result).toEqual(makeExpectedRelease(TV_ZIP_URL))
  })

  test('returns a null zip URL on TV when the payload has no TV artifact', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: validPayload })

    const result = await fetchFromLanding(true)

    expect(result).toEqual(makeExpectedRelease(null))
  })

  test('returns null for a payload without a version', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { filename: validPayload.filename } })

    const result = await fetchFromLanding(false)

    expect(result).toBeNull()
  })

  test('returns null for a prerelease version', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validPayload, version: '0.44.0-rc1' },
    })

    const result = await fetchFromLanding(false)

    expect(result).toBeNull()
  })

  test('returns null when the request fails', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('network down'))

    const result = await fetchFromLanding(false)

    expect(result).toBeNull()
  })

  test('returns null when the TV field is not an object', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { ...validPayload, tv: 'yes' } })

    const result = await fetchFromLanding(true)

    expect(result).toBeNull()
  })
})
