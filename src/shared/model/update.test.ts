jest.mock('../lib/notifications/notificationsHelpers', () => ({
  requestPermissions: jest.fn(),
  scheduleNotification: jest.fn(),
}))

jest.mock('../lib/version-check/fetchLatestRelease', () => ({
  fetchLatestRelease: jest.fn(),
}))

jest.mock('./updateOtaStatus', () => ({
  isOtaUpdateAvailable: jest.fn(),
  readRunningAppVersion: jest.fn(),
}))

import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { requestPermissions, scheduleNotification } from '../lib/notifications/notificationsHelpers'
import { fetchLatestRelease } from '../lib/version-check/fetchLatestRelease'
import { type LatestReleaseInfo } from '../lib/version-check/types'
import { isOnlineAtom } from './network'
import { checkForUpdateAction } from './update'
import { updateDialogVisibleAtom } from './updateInstall'
import { isOtaUpdateAvailable, readRunningAppVersion } from './updateOtaStatus'

const RUNNING_VERSION = '0.40.0'
const RELEASE_VERSION = '0.41.0'
const RELEASE_HTML_URL = 'https://example.com/releases/v0.41.0'
const ZIP_URL = 'https://example.com/slovo-propovedi-v0.41.0.zip'

const makeRelease = (zipDownloadUrl: null | string): LatestReleaseInfo => ({
  body: '',
  htmlUrl: RELEASE_HTML_URL,
  name: RELEASE_VERSION,
  publishedAt: '2026-12-14T00:00:00Z',
  sha256SumsDownloadUrl: null,
  tagName: `v${RELEASE_VERSION}`,
  version: RELEASE_VERSION,
  zipDownloadUrl,
})

const mockedFetchRelease = jest.mocked(fetchLatestRelease)
const mockedRequestPermissions = jest.mocked(requestPermissions)
const mockedScheduleNotification = jest.mocked(scheduleNotification)
const mockedReadRunningVersion = jest.mocked(readRunningAppVersion)
const mockedIsOtaAvailable = jest.mocked(isOtaUpdateAvailable)

const runCheck = async () => {
  const ctx = createCtx()
  isOnlineAtom(ctx, true)
  await checkForUpdateAction(ctx)

  return ctx
}

describe('checkForUpdateAction installable-asset gate', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
    mockedReadRunningVersion.mockResolvedValue(RUNNING_VERSION)
    mockedIsOtaAvailable.mockResolvedValue(false)
    mockedRequestPermissions.mockResolvedValue(true)
    mockedScheduleNotification.mockResolvedValue('notification-id')
  })

  test('shows no dialog and schedules no notification when the release has no installable archive', async () => {
    mockedFetchRelease.mockResolvedValue(makeRelease(null))

    const ctx = await runCheck()

    expect(ctx.get(updateDialogVisibleAtom)).toBe(false)
    expect(mockedScheduleNotification).not.toHaveBeenCalled()
  })

  test('shows the dialog and schedules the notification when the release has an installable archive', async () => {
    mockedFetchRelease.mockResolvedValue(makeRelease(ZIP_URL))

    const ctx = await runCheck()

    expect(ctx.get(updateDialogVisibleAtom)).toBe(true)
    expect(mockedScheduleNotification).toHaveBeenCalledTimes(1)
  })
})
