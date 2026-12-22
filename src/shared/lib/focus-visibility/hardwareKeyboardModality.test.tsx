import { act } from '@testing-library/react-native'
import { DeviceEventEmitter, type KeyDownEvent, Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import {
  disarmKeyboardFocus,
  isKeyboardFocusAtom,
  keyboardInputSourceAtom,
} from './isKeyboardFocus'
import { useFocusModalityRoot } from './useFocusModalityRoot'
import { useIsKeyboardFocus } from './useIsKeyboardFocus'
import { useKeyboardFocusTracking } from './useKeyboardFocusTracking'

const HARDWARE_KEY_EVENT = 'onHWKeyEvent'

const renderTracking = async () => renderHookWithProviders(() => useKeyboardFocusTracking())

const fireHardwareKey = async (eventType: string) => {
  await act(async () => {
    DeviceEventEmitter.emit(HARDWARE_KEY_EVENT, { eventKeyAction: 1, eventType })
  })
}

const renderModality = async () =>
  renderHookWithProviders(
    () => ({
      isKeyboardFocus: useIsKeyboardFocus(),
      rootProps: useFocusModalityRoot(),
    }),
    { ctx },
  )

describe('hardware-key focus modality on touch platforms', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  beforeEach(() => {
    isKeyboardFocusAtom(ctx, false)
  })

  test('starts ring-less on an Android touch device', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderModality()

    expect(result.current.isKeyboardFocus).toBe(false)
  })

  test('arms on a hardware navigation event and disarms on touch press', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderTracking()
    const { result } = await renderModality()

    await fireHardwareKey('down')
    expect(result.current.isKeyboardFocus).toBe(true)
    expect(ctx.get(keyboardInputSourceAtom)).toBe('dpad')

    await act(async () => {
      result.current.rootProps.onTouchStart?.()
    })
    expect(result.current.isKeyboardFocus).toBe(false)
    expect(ctx.get(keyboardInputSourceAtom)).toBeNull()
  })

  test('arms on a hardware Tab keydown captured by the root view', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderModality()
    const event = { nativeEvent: { key: 'Tab' } } as KeyDownEvent

    await act(async () => {
      result.current.rootProps.onKeyDownCapture?.(event)
    })

    expect(result.current.isKeyboardFocus).toBe(true)
    expect(ctx.get(keyboardInputSourceAtom)).toBe('keyboard')
  })

  test('non-navigation hardware events do not arm the ring mode', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderTracking()

    await fireHardwareKey('play')

    expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
  })

  test('a TV is always armed and is never disarmed by touch', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const { result } = await renderModality()

    expect(result.current.isKeyboardFocus).toBe(true)

    await act(async () => {
      disarmKeyboardFocus(ctx)
    })
    expect(result.current.isKeyboardFocus).toBe(true)
  })

  test('iOS never arms without the hardware emitter', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    const { result } = await renderModality()

    expect(result.current.isKeyboardFocus).toBe(false)
  })
})
