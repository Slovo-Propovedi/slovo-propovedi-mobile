/* eslint-disable camelcase -- GitHub/Forgejo release API fields are snake_case */
import axios from 'axios'
import { fetchLatestRelease } from './fetchLatestRelease'
import { type LatestReleaseInfo } from './types'

jest.mock('axios')

const mockIsTvArtifactTarget = jest.fn<Promise<boolean>, []>()

jest.mock('../tv/isTvArtifactTarget', () => ({
  isTvArtifactTarget: () => mockIsTvArtifactTarget(),
}))

const mockedAxios = axios as jest.Mocked<typeof axios>

const LANDING_URL = 'https://slovo-propovedi.ru'
const LANDING_LATEST_URL = `${LANDING_URL}/apk/latest.json`
const LANDING_VERSION = '0.44.0'
const LANDING_ZIP_URL = `${LANDING_URL}/apk/slovo-propovedi-v${LANDING_VERSION}.zip`
const LANDING_SUMS_URL = `${LANDING_URL}/apk/SHA256SUMS.txt`
const LANDING_PAYLOAD = {
  date: '2026-12-30T00:00:00Z',
  downloadUrl: `/apk/slovo-propovedi-v${LANDING_VERSION}.apk`,
  filename: `Slovo.Propovedi v${LANDING_VERSION}.apk`,
  sha256: 'a'.repeat(64),
  size: 1024,
  sourceUrl: 'https://git.lightnode.ru/example',
  version: LANDING_VERSION,
}
const FORGEJO_API_URL =
  'https://git.lightnode.ru/api/v1/repos/Slovo_Propovedi/slovo-propovedi-mobile/releases/latest'
const CODEBERG_API_URL =
  'https://codeberg.org/api/v1/repos/Slovo_Propovedi/slovo-propovedi-mobile/releases/latest'
const GITHUB_API_URL =
  'https://api.github.com/repos/Slovo-Propovedi/slovo-propovedi-mobile/releases/latest'
const ZIP_DOWNLOAD_URL = 'https://example.com/releases/download/v0.3.0/slovo-propovedi-v0.3.0.zip'
const WEB_ZIP_DOWNLOAD_URL =
  'https://example.com/releases/download/v0.3.0/slovo-propovedi-web-v0.3.0.zip'
const TV_ZIP_DOWNLOAD_URL =
  'https://example.com/releases/download/v0.3.0/slovo-propovedi-tv-v0.3.0.zip'
const SUMS_DOWNLOAD_URL = 'https://example.com/releases/download/v0.3.0/SHA256SUMS.txt'
const APK_ZIP_ASSET = { browser_download_url: ZIP_DOWNLOAD_URL, name: 'slovo-propovedi-v0.3.0.zip' }
const WEB_ZIP_ASSET = {
  browser_download_url: WEB_ZIP_DOWNLOAD_URL,
  name: 'slovo-propovedi-web-v0.3.0.zip',
}
const TV_ZIP_ASSET = {
  browser_download_url: TV_ZIP_DOWNLOAD_URL,
  name: 'slovo-propovedi-tv-v0.3.0.zip',
}
const SUMS_ASSET_NAME = 'SHA256SUMS.txt'
const SUMS_ASSET = { browser_download_url: SUMS_DOWNLOAD_URL, name: SUMS_ASSET_NAME }
const NETWORK_ERROR = 'network down'

const replaceIsTV = (isTV: boolean) => mockIsTvArtifactTarget.mockResolvedValue(isTV)
const rejectLanding = () => mockedAxios.get.mockRejectedValueOnce(new Error('Landing unavailable'))
const RELEASE_BODY = 'Release notes\r\nSecond line'
const FORGEJO_RELEASE_HTML_URL =
  'https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/releases/tag/v0.3.0'
const CODEBERG_RELEASE_HTML_URL =
  'https://codeberg.org/Slovo_Propovedi/slovo-propovedi-mobile/releases/tag/v0.3.0'
const GITHUB_RELEASE_HTML_URL =
  'https://github.com/Slovo-Propovedi/slovo-propovedi-mobile/releases/tag/v0.3.0'
const RELEASE_NAME = 'Слово.Проповеди v0.3.0'
const RELEASE_PUBLISHED_AT = '2026-08-01T00:00:00Z'
const RELEASE_TAG = 'v0.3.0'

const validRelease = {
  assets: [APK_ZIP_ASSET, SUMS_ASSET],
  body: RELEASE_BODY,
  draft: false,
  html_url: FORGEJO_RELEASE_HTML_URL,
  name: RELEASE_NAME,
  prerelease: false,
  published_at: RELEASE_PUBLISHED_AT,
  tag_name: RELEASE_TAG,
}

const makeExpectedRelease = (htmlUrl: string): LatestReleaseInfo => ({
  body: 'Release notes\nSecond line',
  htmlUrl,
  name: RELEASE_NAME,
  publishedAt: RELEASE_PUBLISHED_AT,
  sha256SumsDownloadUrl: SUMS_DOWNLOAD_URL,
  tagName: RELEASE_TAG,
  version: '0.3.0',
  zipDownloadUrl: ZIP_DOWNLOAD_URL,
})

describe('fetchLatestRelease', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    mockIsTvArtifactTarget.mockResolvedValue(false)
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('returns the landing release without calling the git sources when landing succeeds', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: LANDING_PAYLOAD })

    const result = await fetchLatestRelease()

    expect(result).toEqual({
      body: '',
      htmlUrl: LANDING_URL,
      name: LANDING_VERSION,
      publishedAt: '',
      sha256SumsDownloadUrl: LANDING_SUMS_URL,
      tagName: `v${LANDING_VERSION}`,
      version: LANDING_VERSION,
      zipDownloadUrl: LANDING_ZIP_URL,
    })
    expect(mockedAxios.get).toHaveBeenCalledTimes(1)
    expect(mockedAxios.get).toHaveBeenCalledWith(LANDING_LATEST_URL, { timeout: 10000 })
    expect(mockedAxios.get).not.toHaveBeenCalledWith(FORGEJO_API_URL, { timeout: 10000 })
    expect(mockedAxios.get).not.toHaveBeenCalledWith(GITHUB_API_URL, { timeout: 10000 })
  })

  test('falls back to Forgejo when landing fails', async () => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: validRelease })

    const result = await fetchLatestRelease()

    expect(result).toEqual(makeExpectedRelease(FORGEJO_RELEASE_HTML_URL))
    expect(mockedAxios.get).toHaveBeenCalledTimes(2)
    expect(mockedAxios.get).toHaveBeenNthCalledWith(1, LANDING_LATEST_URL, { timeout: 10000 })
    expect(mockedAxios.get).toHaveBeenNthCalledWith(2, FORGEJO_API_URL, { timeout: 10000 })
  })

  test('returns parsed release info when Forgejo succeeds', async () => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: validRelease })

    const result = await fetchLatestRelease()

    expect(result).toEqual(makeExpectedRelease(FORGEJO_RELEASE_HTML_URL))
    expect(mockedAxios.get).toHaveBeenCalledTimes(2)
    expect(mockedAxios.get).toHaveBeenNthCalledWith(2, FORGEJO_API_URL, { timeout: 10000 })
  })

  test('falls back to Codeberg when Forgejo fails', async () => {
    rejectLanding()
    mockedAxios.get.mockRejectedValueOnce(new Error('Forgejo unavailable'))
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, html_url: CODEBERG_RELEASE_HTML_URL },
    })

    const result = await fetchLatestRelease()

    expect(result).toEqual(makeExpectedRelease(CODEBERG_RELEASE_HTML_URL))
    expect(mockedAxios.get).toHaveBeenCalledTimes(3)
    expect(mockedAxios.get).toHaveBeenNthCalledWith(3, CODEBERG_API_URL, { timeout: 10000 })
  })

  test('falls back to GitHub when Forgejo and Codeberg fail', async () => {
    rejectLanding()
    mockedAxios.get.mockRejectedValueOnce(new Error('Forgejo unavailable'))
    mockedAxios.get.mockRejectedValueOnce(new Error('Codeberg unavailable'))
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, html_url: GITHUB_RELEASE_HTML_URL },
    })

    const result = await fetchLatestRelease()

    expect(result).toEqual(makeExpectedRelease(GITHUB_RELEASE_HTML_URL))
    expect(mockedAxios.get).toHaveBeenCalledTimes(4)
    expect(mockedAxios.get).toHaveBeenNthCalledWith(4, GITHUB_API_URL, { timeout: 10000 })
  })

  test('returns null when all sources fail', async () => {
    mockedAxios.get.mockRejectedValue(new Error(NETWORK_ERROR))

    const result = await fetchLatestRelease()

    expect(result).toBeNull()
    expect(mockedAxios.get).toHaveBeenCalledTimes(4)
  })

  test('returns null for a prerelease', async () => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: { ...validRelease, prerelease: true } })
    mockedAxios.get.mockRejectedValue(new Error(NETWORK_ERROR))

    const result = await fetchLatestRelease()

    expect(result).toBeNull()
  })

  test('returns null when the tag contains a pre-release suffix', async () => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: { ...validRelease, tag_name: 'v0.3.0-rc.1' } })
    mockedAxios.get.mockRejectedValue(new Error(NETWORK_ERROR))

    const result = await fetchLatestRelease()

    expect(result).toBeNull()
  })

  test('returns null for an invalid response', async () => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: {} })
    mockedAxios.get.mockRejectedValue(new Error(NETWORK_ERROR))

    const result = await fetchLatestRelease()

    expect(result).toBeNull()
  })

  test('finds the checksum asset case-insensitively', async () => {
    rejectLanding()
    const release = {
      ...validRelease,
      assets: [{ browser_download_url: SUMS_DOWNLOAD_URL, name: 'sha256sums.TXT' }],
    }
    mockedAxios.get.mockResolvedValueOnce({ data: release })

    const result = await fetchLatestRelease()

    expect(result?.sha256SumsDownloadUrl).toBe(SUMS_DOWNLOAD_URL)
  })

  test('returns a null checksum URL for a legacy release without the sums asset', async () => {
    rejectLanding()
    const release = { ...validRelease, assets: [APK_ZIP_ASSET] }
    mockedAxios.get.mockResolvedValueOnce({ data: release })

    const result = await fetchLatestRelease()

    expect(result?.sha256SumsDownloadUrl).toBeNull()
  })

  test('returns a null zip URL when only the web export asset is attached', async () => {
    rejectLanding()
    const release = {
      ...validRelease,
      assets: [WEB_ZIP_ASSET, SUMS_ASSET],
    }
    mockedAxios.get.mockResolvedValueOnce({ data: release })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBeNull()
    expect(result?.sha256SumsDownloadUrl).toBe(SUMS_DOWNLOAD_URL)
  })

  test.each([
    { assets: [WEB_ZIP_ASSET, APK_ZIP_ASSET], label: 'web export first' },
    { assets: [APK_ZIP_ASSET, WEB_ZIP_ASSET], label: 'APK first' },
  ])('selects the APK zip when the web export is also attached ($label)', async ({ assets }) => {
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({ data: { ...validRelease, assets } })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBe(ZIP_DOWNLOAD_URL)
  })

  test('selects the phone zip on a non-TV platform when both archives are attached', async () => {
    replaceIsTV(false)
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, assets: [TV_ZIP_ASSET, APK_ZIP_ASSET, SUMS_ASSET] },
    })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBe(ZIP_DOWNLOAD_URL)
  })

  test('selects the TV zip on TV when both archives are attached', async () => {
    replaceIsTV(true)
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, assets: [APK_ZIP_ASSET, WEB_ZIP_ASSET, TV_ZIP_ASSET, SUMS_ASSET] },
    })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBe(TV_ZIP_DOWNLOAD_URL)
    expect(result?.sha256SumsDownloadUrl).toBe(SUMS_DOWNLOAD_URL)
  })

  test('does not fall back to the TV zip on a phone when only the TV archive is attached', async () => {
    replaceIsTV(false)
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, assets: [TV_ZIP_ASSET, SUMS_ASSET] },
    })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBeNull()
    expect(result?.sha256SumsDownloadUrl).toBe(SUMS_DOWNLOAD_URL)
  })

  test('does not fall back to the phone zip on TV when only the phone archive is attached', async () => {
    replaceIsTV(true)
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, assets: [APK_ZIP_ASSET, SUMS_ASSET] },
    })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBeNull()
    expect(result?.sha256SumsDownloadUrl).toBe(SUMS_DOWNLOAD_URL)
  })

  test('never picks the web export on TV', async () => {
    replaceIsTV(true)
    rejectLanding()
    mockedAxios.get.mockResolvedValueOnce({
      data: { ...validRelease, assets: [WEB_ZIP_ASSET, SUMS_ASSET] },
    })

    const result = await fetchLatestRelease()

    expect(result?.zipDownloadUrl).toBeNull()
  })
})
