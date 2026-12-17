import { APP_VERSION } from '../config/version'
import {
  checkAndDownloadOtaUpdate,
  isOtaUpdateAvailable,
  readRunningAppVersion,
} from './updateOtaStatus'

const mockLoadExpoUpdates = jest.fn()

// The real loader does `await import('expo-updates')`, which Jest's CommonJS VM
// cannot intercept (no --experimental-vm-modules). Mock the loader seam instead
// and drive its resolved/rejected outcome per test.
jest.mock('./loadExpoUpdates', () => ({
  loadExpoUpdates: (...args: unknown[]) => mockLoadExpoUpdates(...args),
}))

const MANIFEST = { extra: { expoClient: { version: '0.30.0' } } }

describe('readRunningAppVersion', () => {
  beforeEach(() => {
    mockLoadExpoUpdates.mockReset()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  test('falls back to APP_VERSION when expo-updates cannot be imported', async () => {
    mockLoadExpoUpdates.mockRejectedValueOnce(new Error('expo-updates is not available'))

    const version = await readRunningAppVersion()

    expect(version).toBe(APP_VERSION)
    expect(console.warn).toHaveBeenCalled()
  })

  test('returns the baked version on an embedded launch', async () => {
    mockLoadExpoUpdates.mockResolvedValueOnce({ isEmbeddedLaunch: true, manifest: MANIFEST })

    expect(await readRunningAppVersion()).toBe(APP_VERSION)
  })

  test('returns the running manifest version on an OTA launch', async () => {
    mockLoadExpoUpdates.mockResolvedValueOnce({ isEmbeddedLaunch: false, manifest: MANIFEST })

    expect(await readRunningAppVersion()).toBe('0.30.0')
  })
})

describe('isOtaUpdateAvailable', () => {
  beforeEach(() => {
    mockLoadExpoUpdates.mockReset()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  test('returns false when checkForUpdateAsync throws', async () => {
    mockLoadExpoUpdates.mockResolvedValueOnce({
      checkForUpdateAsync: jest.fn().mockRejectedValue(new Error('network down')),
    })

    expect(await isOtaUpdateAvailable()).toBe(false)
    expect(console.warn).toHaveBeenCalled()
  })

  test('returns true when a bundle is available for this runtime', async () => {
    mockLoadExpoUpdates.mockResolvedValueOnce({
      checkForUpdateAsync: jest.fn().mockResolvedValue({ isAvailable: true }),
    })

    expect(await isOtaUpdateAvailable()).toBe(true)
  })
})

describe('checkAndDownloadOtaUpdate', () => {
  beforeEach(() => {
    mockLoadExpoUpdates.mockReset()
    jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  test('shares one in-flight check between overlapping OTA callers', async () => {
    let resolveCheck: (value: { isAvailable: boolean }) => void = () => {}
    let notifyCheckStarted: () => void = () => {}
    const checkStarted = new Promise<void>(resolve => {
      notifyCheckStarted = resolve
    })
    const checkForUpdateAsync = jest.fn(() => {
      notifyCheckStarted()
      return new Promise<{ isAvailable: boolean }>(resolve => {
        resolveCheck = resolve
      })
    })
    const fetchUpdateAsync = jest.fn()
    mockLoadExpoUpdates.mockResolvedValue({ checkForUpdateAsync, fetchUpdateAsync })

    const foregroundCheck = checkAndDownloadOtaUpdate()
    const dialogGateCheck = isOtaUpdateAvailable()
    await checkStarted
    resolveCheck({ isAvailable: false })
    await Promise.all([foregroundCheck, dialogGateCheck])

    expect(checkForUpdateAsync).toHaveBeenCalledTimes(1)
    expect(fetchUpdateAsync).not.toHaveBeenCalled()
  })

  test('downloads the bundle when the shared check finds one', async () => {
    const fetchUpdateAsync = jest.fn().mockResolvedValue({ isNew: true })
    mockLoadExpoUpdates.mockResolvedValue({
      checkForUpdateAsync: jest.fn().mockResolvedValue({ isAvailable: true }),
      fetchUpdateAsync,
    })

    await checkAndDownloadOtaUpdate()

    expect(fetchUpdateAsync).toHaveBeenCalledTimes(1)
  })

  test('skips the download when no bundle is available', async () => {
    const fetchUpdateAsync = jest.fn()
    mockLoadExpoUpdates.mockResolvedValue({
      checkForUpdateAsync: jest.fn().mockResolvedValue({ isAvailable: false }),
      fetchUpdateAsync,
    })

    await checkAndDownloadOtaUpdate()

    expect(fetchUpdateAsync).not.toHaveBeenCalled()
  })

  test('swallows a failed check with a warning and reports failure', async () => {
    mockLoadExpoUpdates.mockResolvedValue({
      checkForUpdateAsync: jest.fn().mockRejectedValue(new Error('offline')),
    })

    await expect(checkAndDownloadOtaUpdate()).resolves.toBe(false)
    expect(console.warn).toHaveBeenCalled()
  })

  test('swallows a failed download with a warning and reports failure', async () => {
    mockLoadExpoUpdates.mockResolvedValue({
      checkForUpdateAsync: jest.fn().mockResolvedValue({ isAvailable: true }),
      fetchUpdateAsync: jest.fn().mockRejectedValue(new Error('download failed')),
    })

    await expect(checkAndDownloadOtaUpdate()).resolves.toBe(false)
    expect(console.warn).toHaveBeenCalled()
  })
})
