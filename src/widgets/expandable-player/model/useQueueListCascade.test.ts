import { createCtx } from '@reatom/framework'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { isQueueListWarmedAtom } from './queueListWarmed'
import { useQueueListCascade } from './useQueueListCascade'

const renderCascade = (ctx: ReturnType<typeof createCtx>, isMorphing: boolean, isOpen = true) =>
  renderHookWithProviders(
    ({ morphing, open }: { morphing: boolean; open: boolean }) =>
      useQueueListCascade(morphing, open),
    {
      ctx,
      initialProps: { morphing: isMorphing, open: isOpen },
    },
  )

describe('useQueueListCascade', () => {
  test('returns the cascade flag for the first open while the morph is in flight', async () => {
    const ctx = createCtx()
    const { result } = await renderCascade(ctx, true)

    expect(result.current).toBe(true)
    expect(ctx.get(isQueueListWarmedAtom)).toBe(false)
  })

  test('marks the session warmed once the first open morph settles', async () => {
    const ctx = createCtx()
    const { rerender, result } = await renderCascade(ctx, true)

    await rerender({ morphing: false, open: true })

    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
    // The current open keeps its captured mode: the list does not flip
    // mid-open from cascade to immediate.
    expect(result.current).toBe(true)
  })

  test('marks warmed immediately when a list mounts already settled', async () => {
    const ctx = createCtx()
    const { result } = await renderCascade(ctx, false)

    expect(result.current).toBe(true)
    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
  })

  test('renders later opens immediate and keeps the session flag across cycles', async () => {
    const ctx = createCtx()
    const first = await renderCascade(ctx, false)
    await first.unmount()

    const second = await renderCascade(ctx, true)
    expect(second.result.current).toBe(false)

    await second.rerender({ morphing: false, open: true })
    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
    expect(second.result.current).toBe(false)

    await second.unmount()
    const third = await renderCascade(ctx, false)
    expect(third.result.current).toBe(false)
  })

  test('does not wait for any history prewarm timer to land the warm mark', async () => {
    const ctx = createCtx()
    await renderCascade(ctx, false)

    // No timer advance before the check: a settled first mount warms at once.
    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
  })

  test('keeps a pre-mounted closed queue unwarmed until the queue actually opens', async () => {
    const ctx = createCtx()
    const { rerender, result } = await renderCascade(ctx, false, false)

    expect(result.current).toBe(true)
    expect(ctx.get(isQueueListWarmedAtom)).toBe(false)

    await rerender({ morphing: true, open: true })
    expect(ctx.get(isQueueListWarmedAtom)).toBe(false)

    await rerender({ morphing: false, open: true })
    expect(ctx.get(isQueueListWarmedAtom)).toBe(true)
    expect(result.current).toBe(true)
  })
})
