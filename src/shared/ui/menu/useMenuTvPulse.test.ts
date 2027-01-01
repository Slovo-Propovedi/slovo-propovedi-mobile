import { act, renderHook } from '@testing-library/react-native'
import { type SharedValue, withSequence } from 'react-native-reanimated'
import { useMenuTvPulse } from './useMenuTvPulse'

jest.mock('../../lib/tv/useTVKeyEvents', () => ({
  useTVKeyEvents: jest.fn(),
}))

const mockUseTVKeyEvents = (
  jest.requireMock('../../lib/tv/useTVKeyEvents') as { useTVKeyEvents: jest.Mock }
).useTVKeyEvents
const mockedWithSequence = withSequence as jest.Mock

// Android KeyEvent actions delivered by the TV emitter: 0 = down, 1 = up.
const ACTION_DOWN = 0
const ACTION_UP = 1

const shared = (value: number) => ({ value }) as SharedValue<number>

const createDrag = () => ({
  contentY: shared(0),
  dragStart: shared(0),
  dragY: shared(0),
  glowOpacity: shared(0),
  glowX: shared(0),
  glowY: shared(0),
  jellyRadius: shared(28),
  jellyScaleX: shared(1),
  jellyScaleY: shared(1),
})

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handler = mockUseTVKeyEvents.mock.calls.at(-1)?.[0] as
    ((event: { eventKeyAction?: number; eventType: string }) => void) | undefined
  if (!handler) throw new Error('useTVKeyEvents was not called')

  await act(async () => {
    handler(event)
  })
}

const renderTvPulse = async ({ enabled = true }: { enabled?: boolean } = {}) => {
  const drag = createDrag()
  const rendered = await renderHook(() => useMenuTvPulse({ drag, enabled }))

  return { drag, ...rendered }
}

describe('useMenuTvPulse', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  test('pulses the jelly down on a D-pad down release and up on up', async () => {
    await renderTvPulse()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    // Down impulse overshoots upward (-3.5px container, -6.3px content).
    expect(mockedWithSequence.mock.calls[0][0]).toBeCloseTo(-3.5)
    expect(mockedWithSequence.mock.calls[1][0]).toBeCloseTo(-6.3)

    mockedWithSequence.mockClear()
    jest.advanceTimersByTime(250)
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expect(mockedWithSequence.mock.calls[0][0]).toBeCloseTo(3.5)
    expect(mockedWithSequence.mock.calls[1][0]).toBeCloseTo(6.3)
  })

  test('pulses on longUp/longDown releases too', async () => {
    await renderTvPulse()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'longDown' })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expect(mockedWithSequence.mock.calls[0][0]).toBeCloseTo(-3.5)
  })

  test('ignores key-down events and non-arrow keys', async () => {
    await renderTvPulse()

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'down' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'select' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'left' })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockedWithSequence).not.toHaveBeenCalled()
  })

  test('throttles repeated pulses to one per 250ms', async () => {
    await renderTvPulse()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(mockedWithSequence).toHaveBeenCalledTimes(5)

    mockedWithSequence.mockClear()
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(mockedWithSequence).not.toHaveBeenCalled()

    jest.advanceTimersByTime(249)
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(mockedWithSequence).not.toHaveBeenCalled()

    jest.advanceTimersByTime(1)
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
  })

  test('does nothing when disabled (scrolling menu)', async () => {
    await renderTvPulse({ enabled: false })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockedWithSequence).not.toHaveBeenCalled()
  })
})
