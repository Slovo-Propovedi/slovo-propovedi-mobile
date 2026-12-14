import { type Platform as PlatformType } from 'react-native'
import { installFakeDom } from 'shared/lib/testing'

const ANDROID_RECOGNIZE_SPEECH = 'android.speech.action.RECOGNIZE_SPEECH'
const NATIVE_MODULE_NAME = 'ExpoIntentLauncher'

const mockRequireOptionalNativeModule = jest.fn()

jest.mock('expo', () => ({
  requireOptionalNativeModule: (name: string) => mockRequireOptionalNativeModule(name),
}))

type TestPlatform = 'android' | 'ios' | 'web'

interface VoiceInputAvailabilityModule {
  checkVoiceInputAvailable: () => Promise<boolean>
}

// The session cache lives at module scope, so every test must load a fresh copy.
// React Native is re-required together with it so the fresh module reads the
// platform this test set instead of the instance the suite imported earlier.
const loadAvailability = (platform: TestPlatform): VoiceInputAvailabilityModule => {
  jest.resetModules()
  mockRequireOptionalNativeModule.mockClear()
  const reactNative = jest.requireActual<{ Platform: typeof PlatformType }>('react-native')
  jest.replaceProperty(reactNative.Platform, 'OS', platform)

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.resetModules() only affects the CommonJS registry
  return require('./voiceInputAvailability')
}

const nativeProbe = (implementation: () => Promise<boolean>) => ({
  isActivityAvailable: jest.fn(implementation),
})

describe('checkVoiceInputAvailable (Android)', () => {
  test('reports availability from the recognizer-activity probe', async () => {
    const probe = nativeProbe(() => Promise.resolve(true))
    mockRequireOptionalNativeModule.mockReturnValue(probe)
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await expect(checkVoiceInputAvailable()).resolves.toBe(true)
    expect(probe.isActivityAvailable).toHaveBeenCalledWith(ANDROID_RECOGNIZE_SPEECH)
    expect(mockRequireOptionalNativeModule).toHaveBeenCalledWith(NATIVE_MODULE_NAME)
  })

  test('reports unavailability when no activity resolves the intent', async () => {
    mockRequireOptionalNativeModule.mockReturnValue(nativeProbe(() => Promise.resolve(false)))
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await expect(checkVoiceInputAvailable()).resolves.toBe(false)
  })

  test('keeps the legacy optimistic behaviour when the native module is absent', async () => {
    mockRequireOptionalNativeModule.mockReturnValue(null)
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await expect(checkVoiceInputAvailable()).resolves.toBe(true)
  })

  test('keeps the legacy optimistic behaviour on a pre-probe native build', async () => {
    mockRequireOptionalNativeModule.mockReturnValue({})
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await expect(checkVoiceInputAvailable()).resolves.toBe(true)
  })

  test('keeps the legacy optimistic behaviour when the probe itself fails', async () => {
    mockRequireOptionalNativeModule.mockReturnValue(
      nativeProbe(() => Promise.reject(new Error('boom'))),
    )
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await expect(checkVoiceInputAvailable()).resolves.toBe(true)
  })

  test('probes once per session and caches the answer', async () => {
    const probe = nativeProbe(() => Promise.resolve(true))
    mockRequireOptionalNativeModule.mockReturnValue(probe)
    const { checkVoiceInputAvailable } = loadAvailability('android')

    await Promise.all([checkVoiceInputAvailable(), checkVoiceInputAvailable()])
    await checkVoiceInputAvailable()

    expect(probe.isActivityAvailable).toHaveBeenCalledTimes(1)
  })
})

describe('checkVoiceInputAvailable (web)', () => {
  test('is false when the browser has no Speech Recognition API', async () => {
    const dom = installFakeDom()
    try {
      const { checkVoiceInputAvailable } = loadAvailability('web')

      await expect(checkVoiceInputAvailable()).resolves.toBe(false)
      expect(mockRequireOptionalNativeModule).not.toHaveBeenCalled()
    } finally {
      dom.restore()
    }
  })

  test('is true when the browser exposes a recognizer constructor', async () => {
    const dom = installFakeDom()
    Reflect.set(dom.window, 'SpeechRecognition', class {})
    try {
      const { checkVoiceInputAvailable } = loadAvailability('web')

      await expect(checkVoiceInputAvailable()).resolves.toBe(true)
    } finally {
      dom.restore()
    }
  })
})

describe('checkVoiceInputAvailable (unsupported platform)', () => {
  test('is false on iOS, where no recognizer is wired', async () => {
    const { checkVoiceInputAvailable } = loadAvailability('ios')

    await expect(checkVoiceInputAvailable()).resolves.toBe(false)
  })
})
