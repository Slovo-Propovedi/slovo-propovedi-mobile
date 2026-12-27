import { act } from '@testing-library/react-native'
import { setupFakeTimers, teardownFakeTimers } from 'shared/mocks'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { HISTORY_PREWARM_DELAY_MS, useHistoryPrewarm } from './useHistoryPrewarm'

const renderPrewarm = (isMorphing: boolean) =>
  renderHookWithProviders(({ morphing }: { morphing: boolean }) => useHistoryPrewarm(morphing), {
    initialProps: { morphing: isMorphing },
  })

describe('useHistoryPrewarm', () => {
  beforeEach(() => {
    setupFakeTimers()
  })

  afterEach(() => {
    teardownFakeTimers()
  })

  test('waits until the queue morph settles and the prewarm delay elapses', async () => {
    const { rerender, result } = await renderPrewarm(true)

    await act(async () => {
      jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS * 2)
    })
    expect(result.current).toBe(false)

    await rerender({ morphing: false })
    await act(async () => {
      jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS - 1)
    })
    expect(result.current).toBe(false)

    await act(async () => {
      jest.advanceTimersByTime(1)
    })
    expect(result.current).toBe(true)
  })

  test('cancels a pending prewarm when the close morph starts', async () => {
    const { rerender, result } = await renderPrewarm(false)

    await rerender({ morphing: true })
    await act(async () => {
      jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS * 2)
    })
    expect(result.current).toBe(false)
  })

  test('reschedules a canceled prewarm after the morph settles again', async () => {
    const { rerender, result } = await renderPrewarm(false)

    await rerender({ morphing: true })
    await rerender({ morphing: false })
    await act(async () => {
      jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS)
    })
    expect(result.current).toBe(true)
  })

  test('keeps the history page prewarmed across later morph changes', async () => {
    const { rerender, result } = await renderPrewarm(false)

    await act(async () => {
      jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS)
    })
    expect(result.current).toBe(true)

    await rerender({ morphing: true })
    expect(result.current).toBe(true)
    await rerender({ morphing: false })
    expect(result.current).toBe(true)
  })

  test('drops a pending prewarm on unmount', async () => {
    const { unmount } = await renderPrewarm(false)

    await unmount()
    expect(jest.getTimerCount()).toBe(0)
    jest.advanceTimersByTime(HISTORY_PREWARM_DELAY_MS * 2)
  })
})
