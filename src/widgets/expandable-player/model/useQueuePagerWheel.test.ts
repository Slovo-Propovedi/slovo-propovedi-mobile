import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { queuePagerPageAtom, queuePagerProgressSv } from './queuePagerState'
import { useQueuePagerWheel } from './useQueuePagerWheel'

interface WheelHost {
  addEventListener: jest.Mock
  removeEventListener: jest.Mock
}

const createWheelHost = (): { fire: (deltaY: number) => void; host: WheelHost } => {
  let listener: ((event: { deltaY: number; preventDefault: () => void }) => void) | null = null
  const host: WheelHost = {
    addEventListener: jest.fn((_type: string, fn: typeof listener) => {
      listener = fn
    }),
    removeEventListener: jest.fn(),
  }

  return {
    fire: deltaY => listener?.({ deltaY, preventDefault: jest.fn() }),
    host,
  }
}

const renderWheel = async ({
  historyScrollY = 0,
  queueScrollY = 0,
}: { historyScrollY?: number; queueScrollY?: number } = {}) => {
  const { fire, host } = createWheelHost()
  const ctx = getSharedTestCtx()
  queuePagerProgressSv.value = 0
  queuePagerPageAtom(ctx, 'queue')

  await renderHookWithProviders(() =>
    useQueuePagerWheel({
      historyScrollY: makeMutable(historyScrollY),
      node: host,
      queueScrollY: makeMutable(queueScrollY),
    }),
  )

  return { ctx, fire }
}

describe('useQueuePagerWheel', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    queuePagerProgressSv.value = 0
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('accumulates upward wheel deltas at the queue top and switches to history', async () => {
    const { ctx, fire } = await renderWheel()

    await act(async () => {
      fire(-40)
    })
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')

    await act(async () => {
      fire(-40)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('history')
    expect(queuePagerProgressSv.value).toBe(1)
  })

  test('switches back from the history page on the same pull', async () => {
    const { ctx, fire } = await renderWheel()
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1

    await act(async () => {
      fire(-80)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
  })

  test('ignores a scrolled list and downward wheel scrolling', async () => {
    const scrolled = await renderWheel({ queueScrollY: 40 })
    await act(async () => {
      scrolled.fire(-200)
    })
    expect(scrolled.ctx.get(queuePagerPageAtom)).toBe('queue')

    queuePagerPageAtom(scrolled.ctx, 'queue')
    const atTop = await renderWheel()
    await act(async () => {
      atTop.fire(200)
    })
    expect(atTop.ctx.get(queuePagerPageAtom)).toBe('queue')
  })

  test('does not attach a listener off web', async () => {
    restorePlatform.restore()
    const { host } = createWheelHost()
    const ctx = getSharedTestCtx()
    await renderHookWithProviders(() =>
      useQueuePagerWheel({
        historyScrollY: makeMutable(0),
        node: host,
        queueScrollY: makeMutable(0),
      }),
    )

    expect(host.addEventListener).not.toHaveBeenCalled()
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  })
})
