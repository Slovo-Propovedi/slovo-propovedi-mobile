import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { queuePagerPageAtom } from '../../model/queuePagerState'
import { useHistoryPageOpenReset } from './useHistoryPageOpenReset'

describe('useHistoryPageOpenReset', () => {
  beforeEach(() => {
    queuePagerPageAtom(getSharedTestCtx(), 'queue')
  })

  test('returns the history list to its bottom anchor when the pager opens history', async () => {
    const ctx = getSharedTestCtx()
    const scrollToOffset = jest.fn()
    const scrollY = makeMutable(120)
    await renderHookWithProviders(
      () => useHistoryPageOpenReset({ current: { scrollToOffset } }, scrollY),
      { ctx },
    )
    expect(scrollY.value).toBe(0)

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })
    expect(scrollToOffset).toHaveBeenCalledWith({ animated: false, offset: 0 })
    expect(scrollY.value).toBe(0)

    await act(async () => {
      scrollY.value = 180
      queuePagerPageAtom(ctx, 'queue')
    })
    expect(scrollToOffset).toHaveBeenCalledTimes(1)
  })

  test('clears a stale offset on mount and reopens at the anchor after a scroll', async () => {
    const ctx = getSharedTestCtx()
    const scrollToOffset = jest.fn()
    const scrollY = makeMutable(64)
    await renderHookWithProviders(
      () => useHistoryPageOpenReset({ current: { scrollToOffset } }, scrollY),
      { ctx },
    )
    expect(scrollY.value).toBe(0)
    expect(scrollToOffset).not.toHaveBeenCalled()

    await act(async () => {
      queuePagerPageAtom(ctx, 'history')
    })
    expect(scrollToOffset).toHaveBeenCalledWith({ animated: false, offset: 0 })
  })
})
