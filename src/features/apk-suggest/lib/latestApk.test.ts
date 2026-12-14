import { ENV } from 'shared/config'
import { mockConsole } from 'shared/mocks'
import {
  fetchLatestApkRelease,
  parseLatestRelease,
  runApkInstall,
  selectApkArtifact,
} from './latestApk'

const PHONE_FILENAME = 'slovo-propovedi-v0.40.0.apk'
const TV_FILENAME = 'slovo-propovedi-tv-v0.40.0.apk'

const buildPayload = (overrides: Record<string, unknown> = {}) => ({
  date: '2026-12-13T12:00:00Z',
  downloadUrl: `/apk/${PHONE_FILENAME}`,
  filename: PHONE_FILENAME,
  sha256: 'a'.repeat(64),
  size: 60_000_000,
  version: '0.40.0',
  ...overrides,
})

const buildRelease = () => parseLatestRelease(buildPayload())

describe('parseLatestRelease', () => {
  test('parses the phone artifact from the landing payload', () => {
    const release = buildRelease()

    expect(release.phone).toEqual({
      downloadUrl: `/apk/${PHONE_FILENAME}`,
      filename: PHONE_FILENAME,
    })
    expect(release.tv).toBeNull()
  })

  test('derives the download url when latest.json omits it (landing trust chain)', () => {
    const release = parseLatestRelease(
      buildPayload({ downloadUrl: 'https://evil.example/apk/x.apk' }),
    )

    expect(release.phone.downloadUrl).toBe(`/apk/${PHONE_FILENAME}`)
  })

  test('parses the optional TV artifact', () => {
    const release = parseLatestRelease(
      buildPayload({
        tv: {
          downloadUrl: `/apk/${TV_FILENAME}`,
          filename: TV_FILENAME,
          sha256: 'b'.repeat(64),
          size: 61_000_000,
        },
      }),
    )

    expect(release.tv).toEqual({
      downloadUrl: `/apk/${TV_FILENAME}`,
      filename: TV_FILENAME,
    })
  })

  test('rejects a payload whose filename is not a plain apk name', () => {
    expect(() => parseLatestRelease(buildPayload({ filename: '../evil.apk' }))).toThrow()
  })

  test('rejects a payload without a version', () => {
    expect(() => parseLatestRelease(buildPayload({ version: '' }))).toThrow()
  })
})

describe('selectApkArtifact', () => {
  const tvPayload = buildPayload({
    tv: {
      downloadUrl: `/apk/${TV_FILENAME}`,
      filename: TV_FILENAME,
      sha256: 'b'.repeat(64),
      size: 61_000_000,
    },
  })

  test('serves the phone artifact for phone visitors', () => {
    expect(selectApkArtifact(parseLatestRelease(tvPayload), 'phone').downloadUrl).toBe(
      `/apk/${PHONE_FILENAME}`,
    )
  })

  test('serves the TV artifact when present', () => {
    expect(selectApkArtifact(parseLatestRelease(tvPayload), 'tv').downloadUrl).toBe(
      `/apk/${TV_FILENAME}`,
    )
  })

  test('falls back to the phone artifact for TV visitors when latest.json has no tv', () => {
    expect(selectApkArtifact(buildRelease(), 'tv').downloadUrl).toBe(`/apk/${PHONE_FILENAME}`)
  })
})

describe('fetchLatestApkRelease', () => {
  test('fetches latest.json from the landing host with a plain GET', async () => {
    const fetchMock = jest.fn(async () => ({ json: async () => buildPayload(), ok: true }))
    const release = await fetchLatestApkRelease(fetchMock as unknown as typeof fetch)

    expect(fetchMock).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/latest.json`)
    expect(release.phone.filename).toBe(PHONE_FILENAME)
  })

  test('throws on a non-OK response', async () => {
    mockConsole('error')
    const fetchMock = jest.fn(async () => ({ ok: false, status: 503 }))

    await expect(fetchLatestApkRelease(fetchMock as unknown as typeof fetch)).rejects.toThrow(/503/)
  })
})

describe('runApkInstall', () => {
  const tvPayload = buildPayload({
    tv: {
      downloadUrl: `/apk/${TV_FILENAME}`,
      filename: TV_FILENAME,
      sha256: 'b'.repeat(64),
      size: 61_000_000,
    },
  })

  test('navigates to the absolute TV apk url for a TV visitor', async () => {
    const navigate = jest.fn()

    await runApkInstall({
      fetchRelease: async () => parseLatestRelease(tvPayload),
      navigate,
      target: 'tv',
    })

    expect(navigate).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/${TV_FILENAME}`)
  })

  test('navigates to the absolute phone apk url for a phone visitor', async () => {
    const navigate = jest.fn()

    await runApkInstall({
      fetchRelease: async () => parseLatestRelease(tvPayload),
      navigate,
      target: 'phone',
    })

    expect(navigate).toHaveBeenCalledWith(`${ENV.landingUrl}/apk/${PHONE_FILENAME}`)
  })

  test('falls back to the landing root when the release cannot be fetched', async () => {
    mockConsole('error')
    const navigate = jest.fn()

    await runApkInstall({
      fetchRelease: async () => {
        throw new Error('offline')
      },
      navigate,
      target: 'phone',
    })

    expect(navigate).toHaveBeenCalledWith(ENV.landingUrl)
  })

  test('falls back to the landing root when the payload is malformed', async () => {
    mockConsole('error')
    const navigate = jest.fn()

    await runApkInstall({
      fetchRelease: async () => parseLatestRelease({ version: '0.40.0' }),
      navigate,
      target: 'phone',
    })

    expect(navigate).toHaveBeenCalledWith(ENV.landingUrl)
  })
})
