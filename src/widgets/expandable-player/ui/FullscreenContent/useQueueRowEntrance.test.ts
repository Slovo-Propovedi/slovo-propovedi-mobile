import { renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { getQueueRowEntranceDelay, QUEUE_ROW_FADE_MS } from './queueRowEntrance'
import { useQueueRowEntrance } from './useQueueRowEntrance'

describe('useQueueRowEntrance', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('fades a cold row in after its staggered delay on the UI thread', async () => {
    const withDelaySpy = jest.spyOn(Reanimated, 'withDelay')
    const withTimingSpy = jest.spyOn(Reanimated, 'withTiming')

    await renderHook(() => useQueueRowEntrance(2, true))

    expect(withDelaySpy).toHaveBeenCalledWith(getQueueRowEntranceDelay(2), expect.anything())
    expect(withTimingSpy).toHaveBeenCalledWith(1, { duration: QUEUE_ROW_FADE_MS })
  })

  test('leaves a warmed row fully visible without any animation work', async () => {
    const withDelaySpy = jest.spyOn(Reanimated, 'withDelay')
    const withTimingSpy = jest.spyOn(Reanimated, 'withTiming')
    jest.mocked(Reanimated.withTiming).mockClear()

    const { result } = await renderHook(() => useQueueRowEntrance(2, false))

    expect(result.current).toMatchObject({ opacity: 1 })
    expect(withDelaySpy).not.toHaveBeenCalled()
    expect(withTimingSpy).not.toHaveBeenCalled()
  })

  test('waits for the queue to become active before starting the cascade', async () => {
    const withDelaySpy = jest.spyOn(Reanimated, 'withDelay')
    jest.mocked(Reanimated.withTiming).mockClear()

    const { rerender, result } = await renderHook(
      ({ isActive }: { isActive: boolean }) => useQueueRowEntrance(1, true, isActive),
      { initialProps: { isActive: false } },
    )

    expect(result.current).toMatchObject({ opacity: 0 })
    expect(withDelaySpy).not.toHaveBeenCalled()
    expect(Reanimated.withTiming).not.toHaveBeenCalled()

    await rerender({ isActive: true })

    expect(withDelaySpy).toHaveBeenCalledWith(getQueueRowEntranceDelay(1), expect.anything())
    expect(Reanimated.withTiming).toHaveBeenCalledWith(1, { duration: QUEUE_ROW_FADE_MS })
  })
})
