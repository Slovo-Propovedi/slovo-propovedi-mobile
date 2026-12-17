import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import {
  reloadAsync,
  type UpdateInfo,
  type UpdateInfoNew,
  UpdateInfoType,
  type UseUpdatesReturnType,
} from 'expo-updates'
import { AppState, type AppStateStatus, useColorScheme } from 'react-native'
import { isPlayingAtom } from 'entities/player'
import { mockConsole, renderHookWithProviders } from 'shared/mocks'
import {
  checkAndDownloadOtaUpdate,
  otaResumeCheckRequiredAtom,
  updateDialogVisibleAtom,
  updateStateAtom,
} from 'shared/model'
import { DarkTheme, dynamicColorsEnabledAtom, LightTheme, themeModeAtom } from 'shared/ui/theme'
import { useOtaForegroundCheck } from '../useOtaForegroundCheck/index.native'
import { useOtaAutoApply } from './index.native'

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

interface ReloadScreenAssetMock {
  downloadAsync: jest.Mock
  downloaded: boolean
  localUri: string
  uri: string
}

// jest-expo maps every image to the same module id (1), so give the two splash
// images explicit ids to keep the Asset.fromModule mapping readable and distinct.
jest.mock('../../../../../assets/light-splash-icon.png', () => 303)
jest.mock('../../../../../assets/dark-splash-icon.png', () => 202)

jest.mock('expo-asset', () => {
  const createAssetMock = (localUri: string): ReloadScreenAssetMock => {
    const asset = {
      downloadAsync: jest.fn(),
      downloaded: false,
      localUri,
      uri: `https://mock/${localUri.split('/').pop()}`,
    }
    asset.downloadAsync.mockResolvedValue(asset)
    return asset
  }

  const fallbackAsset = createAssetMock('file:///mock-asset')
  const lightSplashAsset = createAssetMock('file:///data/user/0/light-splash-icon.png')
  const darkSplashAsset = createAssetMock('file:///data/user/0/dark-splash-icon.png')
  const assetsByModule = new Map([
    [202, darkSplashAsset],
    [303, lightSplashAsset],
  ])
  const fromModule = jest.fn((module: number) => assetsByModule.get(module) ?? fallbackAsset)

  return { Asset: { fromModule }, mockReloadScreenAssets: { darkSplashAsset, lightSplashAsset } }
})

// Material You colors live in the native `Color.android.dynamic` proxy, unavailable
// under Jest. Stub the palette source so a dynamic theme provably differs from the
// static brand palette the reload screen must keep using.
jest.mock('shared/ui/theme/constants', () => {
  const actual = jest.requireActual('shared/ui/theme/constants')
  return {
    ...actual,
    buildDynamicTheme: () => ({
      ...actual.LightTheme,
      background: '#1c1b1f',
      primary: '#6750a4',
    }),
  }
})

// ThemeProvider reads its own internal Appearance module, so patch the hook itself.
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}))

const { darkSplashAsset, lightSplashAsset } = jest.requireMock<{
  mockReloadScreenAssets: {
    darkSplashAsset: ReloadScreenAssetMock
    lightSplashAsset: ReloadScreenAssetMock
  }
}>('expo-asset').mockReloadScreenAssets

jest.useFakeTimers()

const mockReloadAsync = jest.mocked(reloadAsync)
const mockCheckAndDownloadOtaUpdate = jest.mocked(checkAndDownloadOtaUpdate)
const mockedUseColorScheme = useColorScheme as jest.MockedFunction<typeof useColorScheme>
const UPDATE_ID = 'update-1'

const DYNAMIC_COLOR_CASES = [
  {
    expectedBackground: LightTheme.primary,
    expectedIcon: lightSplashAsset.localUri,
    scheme: 'light' as const,
  },
  {
    expectedBackground: DarkTheme.background,
    expectedIcon: darkSplashAsset.localUri,
    scheme: 'dark' as const,
  },
]

const newUpdate = (updateId: string): UpdateInfoNew => ({
  createdAt: new Date(0),
  manifest: { assets: [], commitTime: 0, id: updateId },
  type: UpdateInfoType.NEW,
  updateId,
})

const rollback = (): UpdateInfo => ({
  ...newUpdate(UPDATE_ID),
  manifest: undefined,
  type: UpdateInfoType.ROLLBACK,
  updateId: undefined,
})

const setUpdates = (downloadedUpdate: UpdateInfo, isUpdatePending = true): void => {
  mockUpdates = {
    downloadedUpdate,
    isDownloading: false,
    isRestarting: false,
    isUpdatePending,
  }
}

const setPlaying = async (ctx: ReturnType<typeof createCtx>, isPlaying: boolean) => {
  await act(async () => {
    isPlayingAtom(ctx, isPlaying)
  })
}

const mount = async (
  options: {
    includeForegroundCheck?: boolean
    pending?: boolean
    playing?: boolean
    update?: UpdateInfo
  } = {},
) => {
  jest.clearAllMocks()
  mockCheckAndDownloadOtaUpdate.mockReset()
  mockCheckAndDownloadOtaUpdate.mockResolvedValue(true)
  const ctx = createCtx()
  updateStateAtom(ctx, 'idle')
  updateDialogVisibleAtom(ctx, false)
  if (options.playing) await setPlaying(ctx, true)
  setUpdates(options.update ?? newUpdate(UPDATE_ID), options.pending ?? true)

  const RenderAutoApply = () => {
    useOtaAutoApply()
  }
  const RenderBoth = () => {
    useOtaAutoApply()
    useOtaForegroundCheck()
  }

  return renderHookWithProviders(options.includeForegroundCheck ? RenderBoth : RenderAutoApply, {
    ctx,
  })
}

const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    jest.advanceTimersByTime(ms)
  })
}

let appStateHandlers: Array<(state: AppStateStatus) => void> = []

const setAppState = async (state: AppStateStatus): Promise<void> => {
  await act(async () => {
    appStateHandlers.forEach(handler => handler(state))
  })
}

describe('useOtaAutoApply', () => {
  beforeEach(() => {
    AppState.currentState = 'active'
    appStateHandlers = []
    mockConsole('warn')
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
      const listener = handler as (state: AppStateStatus) => void
      appStateHandlers.push(listener)
      return {
        remove: () => {
          appStateHandlers = appStateHandlers.filter(candidate => candidate !== listener)
        },
      }
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    mockedUseColorScheme.mockReturnValue('light')
  })

  test('does not reload before the 5s delay', async () => {
    await mount()
    await advance(4999)
    expect(mockReloadAsync).not.toHaveBeenCalled()
    await advance(1)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test('reloads once when idle with a pending NEW bundle', async () => {
    await mount()
    await advance(5000)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test('mirrors the light splash on the reload screen', async () => {
    await mount()
    await advance(5000)
    expect(mockReloadAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        reloadScreenOptions: expect.objectContaining({
          backgroundColor: LightTheme.primary,
          fade: true,
          image: { height: 152, url: lightSplashAsset.localUri, width: 152 },
          imageResizeMode: 'contain',
          spinner: { enabled: false },
        }),
      }),
    )
  })

  test('mirrors the dark splash on the reload screen', async () => {
    const { ctx } = await mount()
    await act(async () => {
      themeModeAtom(ctx, 'dark')
    })
    await advance(5000)
    expect(mockReloadAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        reloadScreenOptions: expect.objectContaining({
          backgroundColor: DarkTheme.background,
          image: { height: 152, url: darkSplashAsset.localUri, width: 152 },
        }),
      }),
    )
  })

  test.each(DYNAMIC_COLOR_CASES)(
    'keeps the static brand background in $scheme theme when dynamic colors are enabled',
    async ({ expectedBackground, expectedIcon, scheme }) => {
      mockedUseColorScheme.mockReturnValue(scheme)
      const { ctx } = await mount()
      await act(async () => {
        dynamicColorsEnabledAtom(ctx, true)
      })
      await advance(5000)

      expect(mockReloadAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          reloadScreenOptions: expect.objectContaining({
            backgroundColor: expectedBackground,
            image: { height: 152, url: expectedIcon, width: 152 },
          }),
        }),
      )
    },
  )

  test('still reloads without an icon when the asset cannot be downloaded', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    lightSplashAsset.downloadAsync.mockRejectedValueOnce(new Error('asset download failed'))
    await mount()
    await advance(5000)

    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
    const reloadOptions = mockReloadAsync.mock.calls[0]?.[0]
    expect(reloadOptions?.reloadScreenOptions?.image).toBeUndefined()
  })

  test('picks up a bundle that becomes pending after launch', async () => {
    const { rerender } = await mount({ pending: false })
    await advance(5000)
    expect(mockReloadAsync).not.toHaveBeenCalled()

    setUpdates(newUpdate(UPDATE_ID))
    await rerender(undefined)
    await advance(5000)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test('does not reload while the app is in the background', async () => {
    await mount()
    await setAppState('background')
    await advance(10_000)

    expect(mockReloadAsync).not.toHaveBeenCalled()
  })

  test('reloads a pending bundle after returning to the foreground', async () => {
    await mount()
    await setAppState('background')
    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()

    await setAppState('active')
    await advance(4999)
    expect(mockReloadAsync).not.toHaveBeenCalled()
    await advance(1)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test('applies a pending bundle only once per session', async () => {
    const { rerender } = await mount()
    await advance(5000)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
    setUpdates(newUpdate(UPDATE_ID))
    await rerender(undefined)
    await advance(60_000)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test.each([
    { name: 'never reloads for a ROLLBACK directive', options: { update: rollback() } },
    { name: 'does not reload while the player is playing', options: { playing: true } },
  ])('$name', async ({ options }) => {
    await mount(options)
    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()
  })

  test.each([
    { name: 'arms a fresh 5s window when playback pauses', playing: true },
    { name: 'cancels the armed reload when playback starts, re-arms on pause', playing: false },
  ])('$name', async ({ playing }) => {
    const { ctx } = await mount({ playing })
    if (!playing) await advance(3000)
    await setPlaying(ctx, !playing)
    await advance(playing ? 0 : 10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()
    await setPlaying(ctx, false)
    await advance(4999)
    expect(mockReloadAsync).not.toHaveBeenCalled()
    await advance(1)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })

  test('applies a bundle from a forced resume check only after playback stops', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    const { ctx, rerender } = await mount({
      includeForegroundCheck: true,
      pending: false,
      playing: true,
    })

    mockCheckAndDownloadOtaUpdate.mockRejectedValueOnce(new Error('offline'))
    await setAppState('active')
    await setAppState('background')
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(1)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(true)

    // The forced resume check runs while the player is playing and downloads
    // the bundle; apply must still wait for playback to stop.
    mockCheckAndDownloadOtaUpdate.mockImplementationOnce(async () => {
      setUpdates(newUpdate(UPDATE_ID))
      return true
    })
    await setAppState('active')
    await rerender(undefined)
    expect(mockCheckAndDownloadOtaUpdate).toHaveBeenCalledTimes(2)
    expect(ctx.get(otaResumeCheckRequiredAtom)).toBe(false)

    await advance(10_000)
    expect(mockReloadAsync).not.toHaveBeenCalled()

    await setPlaying(ctx, false)
    await advance(4999)
    expect(mockReloadAsync).not.toHaveBeenCalled()
    await advance(1)
    expect(mockReloadAsync).toHaveBeenCalledTimes(1)
  })
})
