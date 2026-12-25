import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { queuePagerPageAtom } from '../../model/queuePagerState'
import { useQueuePageReturnReset } from './useQueuePageReturnReset'

describe('useQueuePageReturnReset', () => {
  beforeEach(() => {
    queuePagerPageAtom(getSharedTestCtx(), 'queue')
  })

  test('resets the queue list to the top when the pager returns from history', async () => {
    const ctx = getSharedTestCtx()
    const scrollToOffset = jest.fn()
    const scrollY = makeMutable(120)
    await renderHookWithProviders(
      () => useQueuePageReturnReset({ current: { scrollToOffset } }, scrollY),
      { ctx },
    )

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })
    expect(scrollToOffset).not.toHaveBeenCalled()
    expect(scrollY.value).toBe(120)

    await act(async () => {
      queuePagerPageAtom(ctx, 'queue')
    })
    expect(scrollToOffset).toHaveBeenCalledWith({ animated: false, offset: 0 })
    expect(scrollY.value).toBe(0)
  })

  test('keeps the queue offset on the initial mount and when leaving for history', async () => {
    const ctx = getSharedTestCtx()
    const scrollToOffset = jest.fn()
    const scrollY = makeMutable(64)
    await renderHookWithProviders(
      () => useQueuePageReturnReset({ current: { scrollToOffset } }, scrollY),
      { ctx },
    )

    expect(scrollToOffset).not.toHaveBeenCalled()
    expect(scrollY.value).toBe(64)

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })
    expect(scrollToOffset).not.toHaveBeenCalled()
    expect(scrollY.value).toBe(64)
  })
})
