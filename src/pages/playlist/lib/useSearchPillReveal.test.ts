import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { SEARCH_PILL_REVEAL_DELAY_MS } from './searchPillStretch'
import { useSearchPillReveal } from './useSearchPillReveal'

// React's async act schedules through the microtask/immediate queues; faking
// only the clock keeps the render loop untouched while the reveal timer runs.
jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] })

const advanceRevealDelay = async () => {
  await act(async () => {
    jest.advanceTimersByTime(SEARCH_PILL_REVEAL_DELAY_MS)
  })
}

describe('useSearchPillReveal', () => {
  test('flips the pill visible only after the fixed delay', async () => {
    const setVisible = jest.fn()
    const { result } = await renderHookWithProviders(() => useSearchPillReveal(setVisible))

    await act(async () => {
      result.current.revealAfterDelay()
    })

    expect(setVisible).not.toHaveBeenCalled()

    await advanceRevealDelay()

    expect(setVisible).toHaveBeenCalledTimes(1)
    expect(setVisible).toHaveBeenCalledWith(true)
  })

  test('a repeated pull during the delay cannot stack a second timer', async () => {
    const setVisible = jest.fn()
    const { result } = await renderHookWithProviders(() => useSearchPillReveal(setVisible))

    await act(async () => {
      result.current.revealAfterDelay()
      result.current.revealAfterDelay()
    })
    await advanceRevealDelay()

    expect(setVisible).toHaveBeenCalledTimes(1)
  })

  test('cancelling during the delay keeps the pill hidden', async () => {
    const setVisible = jest.fn()
    const { result } = await renderHookWithProviders(() => useSearchPillReveal(setVisible))

    await act(async () => {
      result.current.revealAfterDelay()
      result.current.cancelReveal()
    })
    await advanceRevealDelay()

    expect(setVisible).not.toHaveBeenCalled()
  })

  test('unmounting clears a pending reveal', async () => {
    const setVisible = jest.fn()
    const { result, unmount } = await renderHookWithProviders(() => useSearchPillReveal(setVisible))

    await act(async () => {
      result.current.revealAfterDelay()
    })
    await unmount()
    await advanceRevealDelay()

    expect(setVisible).not.toHaveBeenCalled()
  })
})
