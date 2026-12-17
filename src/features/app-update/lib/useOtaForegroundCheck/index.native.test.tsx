import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { reloadAsync, type UseUpdatesReturnType } from 'expo-updates'
import { AppState, type AppStateStatus } from 'react-native'
import { isPlayingAtom } from 'entities/player'
import { mockConsole, renderHookWithProviders } from 'shared/mocks'
import {
  checkAndDownloadOtaUpdate,
  OTA_FOREGROUND_CHECK_THROTTLE_MS,
  otaResumeCheckRequiredAtom,
  updateDialogVisibleAtom,
  type UpdateState,
  updateStateAtom,
} from 'shared/model'
import { useOtaForegroundCheck } from './index.native'

// entities/player pulls native expo-audio, which throws at import in Jest.
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }))

let mockUpdates: Partial<UseUpdatesReturnType> = {}

jest.mock('expo-updates', () => ({
  reloadAsync: jest.fn(async () => undefined),
  UpdateInfoType: { NEW: 'new', ROLLBACK: 'rollback' },
  useUpdates: () => mockUpdates,
}))

jest.mock('shared/model', () => {
  const actual = jest.requireActual('shared/model')
  return {
    ...actual,
    checkAndDownloadOtaUpdate: jest.fn(async () => true),
  }
})

jest.useFakeTimers()

const PERIOD_MS = 6 * 60 * 60 * 1000

const mockCheckAndDownloadOtaUpdate = jest.mocked(checkAndDownloadOtaUpdate)
const mockReloadAsync = jest.mocked(reloadAsync)

let appStateHandler: (state: AppStateStatus) => void = () => {}

interface MountOptions {
  dialogVisible?: boolean
  isRestarting?: boolean
  playing?: boolean
  updateState?: UpdateState
}

const mount = async (options: MountOptions = {}) => {
  jest.clearAllMocks()
  mockCheckAndDownloadOtaUpdate.mockResolvedValue(true)
  mockUpdates = { isRestarting: options.isRestarting ?? false }
  const ctx = createCtx()
  updateStateAtom(ctx, options.updateState ?? 'idle')
  updateDialogVisibleAtom(ctx, options.dialogVisible ?? false)
  if (options.playing) isPlayingAtom(ctx, true)

  return renderHookWithProviders(() => useOtaForegroundCheck(), { ctx })
}

const setAppState = async (state: AppStateStatus): Promise<void> => {
  await act(async () => {
    appStateHandler(state)
  })
}

// Models a pure foreground return without the background transition, so the
// foreground gate is tested on its own (the background trigger has its own tests).
const resume = async (): Promise<void> => {
  await setAppState('inactive')
  await setAppState('active')
}

const background = async (): Promise<void> => {
  await setAppState('active')
  await setAppState('background')
}

const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

describe('useOtaForegroundCheck', () => {
  beforeEach(() => {
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    AppState.currentState = 'active'
    mockConsole('warn')
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
      appStateHandler = handler as (state: AppStateStatus) => void
      return { remove: jest.fn() }
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('checks for an update on the first resume', async () => {
    await mount()
    await resume()

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('ignores the initial active state of a cold start', async () => {
    await mount()
    await setAppState('active')

    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()
  })

  test('checks for an update when the app moves to the background', async () => {
    await mount()
    await background()

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('checks the background on the first background transition after mount', async () => {
    await mount()
    await setAppState('background')

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('ignores an initial background state without an active transition', async () => {
    AppState.currentState = 'background'
    await mount()
    await setAppState('background')

    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()
  })

  test('logs the appstate transition and check decision', async () => {
    await mount()
    await resume()

    expect(jest.mocked(console.warn)).toHaveBeenCalledWith('[ota] appstate inactive -> active')
    expect(jest.mocked(console.warn)).toHaveBeenCalledWith(
      '[ota] check trigger=foreground outcome=run',
    )
  })

  test('logs the cold-start active state as ignored', async () => {
    await mount()
    await setAppState('active')

    expect(jest.mocked(console.warn)).toHaveBeenCalledWith(
      '[ota] check trigger=foreground outcome=cold-ignored',
    )
  })

  test('a resume right after a background check is throttled after the background check ran', async () => {
    await mount()
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    await advance(1000)
    await setAppState('active')

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('downloads in the background even while the player is playing', async () => {
    await mount({ playing: true })
    await background()

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('downloads in the background without applying a reload', async () => {
    await mount()
    await background()

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()
  })

  test('throttles background checks to one per throttle window', async () => {
    await mount()
    await background()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    await setAppState('active')
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('checks the background again once the throttle window elapses', async () => {
    const { ctx } = await mount()
    await background()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    // The player playing skips the resume check without consuming the window,
    // leaving the elapsed window available to the next background transition.
    await act(async () => {
      isPlayingAtom(ctx, true)
    })
    await advance(OTA_FOREGROUND_CHECK_THROTTLE_MS)
    await setAppState('active')
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
  })

  test('a skipped background check does not consume the throttle window', async () => {
    const { ctx } = await mount({ dialogVisible: true, playing: true })
    await background()
    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()

    await act(async () => {
      updateDialogVisibleAtom(ctx, false)
    })
    await setAppState('active')
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('throttles resume checks to one per throttle window', async () => {
    await mount()
    await resume()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    await resume()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    await advance(OTA_FOREGROUND_CHECK_THROTTLE_MS)
    await resume()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
  })

  test.each([
    { name: 'while the update dialog is visible', options: { dialogVisible: true } },
    { name: 'while the APK update flow is busy', options: { updateState: 'downloading' as const } },
    { name: 'while the player is playing', options: { playing: true } },
    { name: 'while an OTA reload is already in flight', options: { isRestarting: true } },
  ])('skips the resume check $name', async ({ options }) => {
    await mount(options)
    await resume()

    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()
  })

  test('a skipped resume does not consume the throttle window', async () => {
    const { ctx } = await mount({ playing: true })
    await resume()
    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()

    await act(async () => {
      isPlayingAtom(ctx, false)
    })
    await resume()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('swallows a failed check with a warning', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))

    await resume()

    expect(warn).toHaveBeenCalled()
    expect(ctx.get(updateStateAtom)).toBe('idle')
  })

  test('runs a periodic check while the app stays foregrounded', async () => {
    await mount()
    await advance(PERIOD_MS)

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('runs the periodic check while the player is playing without reloading', async () => {
    await mount({ playing: true })
    await advance(PERIOD_MS)

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()
  })

  test('clears the periodic timer while backgrounded', async () => {
    await mount()
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)

    await advance(PERIOD_MS * 2)

    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('a failed background check forces the next resume check despite the throttle', async () => {
    mockConsole('warn')
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await background()
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(false)
  })

  test('a failed background download reported as false forces the next resume check', async () => {
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockResolvedValueOnce(false)
    await background()
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
  })

  test('consumes the forced flag and throttle window after the forced check', async () => {
    mockConsole('warn')
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await background()
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(false)

    await setAppState('background')
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
  })

  test('does not run the forced check on the cold-start first active transition', async () => {
    const { ctx } = await mount()
    await act(async () => {
      otaResumeCheckRequiredAtom(ctx, true)
    })

    await setAppState('active')

    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)
  })

  test('a successful background download does not force the next resume check', async () => {
    const { ctx } = await mount()
    await background()
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(false)

    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
  })

  test('a skipped busy background check does not force the next resume check', async () => {
    const { ctx } = await mount({ dialogVisible: true, playing: true })
    await background()

    expect(mockCheckAndDownloadOtaUpdate).not.toHaveBeenCalled()
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(false)
  })

  test('a failed forced resume check re-arms the flag for the next resume', async () => {
    mockConsole('warn')
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await background()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('still offline'))
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    await setAppState('background')
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(3)
  })

  test('a busy forced resume keeps the flag for the next resume', async () => {
    mockConsole('warn')
    const { ctx } = await mount()
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await background()
    await act(async () => {
      updateDialogVisibleAtom(ctx, true)
    })
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    await act(async () => {
      updateDialogVisibleAtom(ctx, false)
    })
    await setAppState('background')
    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
  })

  test('a forced resume check runs while the player is playing without reloading', async () => {
    mockConsole('warn')
    const { ctx } = await mount({ playing: true })
    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await background()
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    await setAppState('active')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()
  })
})
