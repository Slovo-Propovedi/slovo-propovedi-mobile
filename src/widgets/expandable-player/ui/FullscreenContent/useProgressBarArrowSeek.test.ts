import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useProgressBarArrowSeek } from './useProgressBarArrowSeek'

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return { isPlayerExpandedAtom: atom(true, 'mockIsPlayerExpandedAtom') }
})

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
  tag?: number
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

// The hook subscribes through `react-native`'s root export, which re-exports
// this module's default. Mocking the module keeps the real TVEventHandler (a
// native event emitter) out of the test and lets each test drive the handler.
jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

// ReactAndroidHWInputDeviceHelper encodes a D-pad press as an Android KeyEvent
// action: ACTION_DOWN is 0, ACTION_UP is 1.
const ACTION_DOWN = 0
const ACTION_UP = 1
const HOLD_DELAY_MS = 500

const mockTapSeek = jest.fn()
const mockStartSeek = jest.fn()
const mockStopSeek = jest.fn()

const renderSeek = (enabled = true) =>
  renderHookWithProviders(
    (props: { enabled: boolean }) =>
      useProgressBarArrowSeek({
        enabled: props.enabled,
        startSeek: mockStartSeek,
        stopSeek: mockStopSeek,
        tapSeek: mockTapSeek,
      }),
    { ctx, initialProps: { enabled } },
  )

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    handler(event)
  })
}

const advanceHoldDelay = async () => {
  await act(async () => {
    jest.advanceTimersByTime(HOLD_DELAY_MS)
  })
}

describe('useProgressBarArrowSeek', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    jest.replaceProperty(Platform, 'OS', 'android')
    isPlayerExpandedAtom(ctx, true)
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  test('does nothing while the progress bar is not focused', async () => {
    await renderSeek(false)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(mockTapSeek).not.toHaveBeenCalled()
  })

  test('does nothing while the player is collapsed', async () => {
    isPlayerExpandedAtom(ctx, false)
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(mockTapSeek).not.toHaveBeenCalled()
  })

  test('does nothing on non-Android platforms', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(mockTapSeek).not.toHaveBeenCalled()
  })

  test('a released direction (the default Android TV tap encoding) seeks by one step', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'left' })
    await advanceHoldDelay()

    expect(mockTapSeek).toHaveBeenCalledWith('backward')
    expect(mockStartSeek).not.toHaveBeenCalled()
  })

  test('a held direction taps first and starts the continuous seek after the hold delay', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'right' })

    expect(mockTapSeek).toHaveBeenCalledWith('forward')
    expect(mockStartSeek).not.toHaveBeenCalled()

    await advanceHoldDelay()

    expect(mockStartSeek).toHaveBeenCalledWith('forward')

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'right' })

    expect(mockStopSeek).toHaveBeenCalled()
  })

  test('repeated key-down events of the same direction do not re-tap', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'left' })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'left' })

    expect(mockTapSeek).toHaveBeenCalledTimes(1)
  })

  test('switching direction mid-hold restarts the gesture', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'right' })
    await advanceHoldDelay()
    expect(mockStartSeek).toHaveBeenLastCalledWith('forward')

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'left' })

    expect(mockStopSeek).toHaveBeenCalled()
    expect(mockTapSeek).toHaveBeenLastCalledWith('backward')

    await advanceHoldDelay()

    expect(mockStartSeek).toHaveBeenLastCalledWith('backward')
  })

  test('an OS long press starts the continuous seek and release stops it', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'longRight' })

    expect(mockStartSeek).toHaveBeenCalledWith('forward')
    expect(mockTapSeek).not.toHaveBeenCalled()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'longRight' })

    expect(mockStopSeek).toHaveBeenCalled()
  })

  test('losing focus mid-gesture stops the seek and clears the hold timer', async () => {
    const { rerender } = await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'right' })

    await act(async () => {
      rerender({ enabled: false })
    })

    expect(mockStopSeek).toHaveBeenCalled()

    await advanceHoldDelay()

    expect(mockStartSeek).not.toHaveBeenCalled()
  })

  test('ignores non-direction keys', async () => {
    await renderSeek()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'select' })

    expect(mockTapSeek).not.toHaveBeenCalled()
    expect(mockStartSeek).not.toHaveBeenCalled()
  })
})
