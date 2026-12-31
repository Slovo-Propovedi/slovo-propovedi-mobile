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

const createWheelHost = (): {
  fire: (deltaY: number, deltaMode?: number) => jest.Mock
  host: WheelHost
} => {
  let listener:
    ((event: { deltaMode: number; deltaY: number; preventDefault: () => void }) => void) | null =
    null
  const host: WheelHost = {
    addEventListener: jest.fn((_type: string, fn: typeof listener) => {
      listener = fn
    }),
    removeEventListener: jest.fn(),
  }

  return {
    fire: (deltaY, deltaMode = 0) => {
      const preventDefault = jest.fn()

      listener?.({ deltaMode, deltaY, preventDefault })

      return preventDefault
    },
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
  const historyScroll = makeMutable(historyScrollY)
  const queueScroll = makeMutable(queueScrollY)

  await renderHookWithProviders(() =>
    useQueuePagerWheel({
      historyScrollY: historyScroll,
      node: host,
      queueScrollY: queueScroll,
    }),
  )

  return { ctx, fire, historyScrollY: historyScroll, queueScrollY: queueScroll }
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

  test('accumulates pixel-mode wheel notches at the queue top and switches on the second', async () => {
    const { ctx, fire } = await renderWheel()

    await act(async () => {
      fire(-100, 0)
    })
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')

    await act(async () => {
      fire(-100, 0)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('history')
    expect(queuePagerProgressSv.value).toBe(1)
  })

  test('normalizes line-mode notches and switches back from the history page on wheel-down', async () => {
    const { ctx, fire } = await renderWheel()
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1

    await act(async () => {
      fire(3, 1)
    })
    expect(ctx.get(queuePagerPageAtom)).toBe('history')

    await act(async () => {
      fire(3, 1)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
  })

  test('keeps scrolling the history list after the switch instead of flipping back on momentum', async () => {
    const { ctx, fire } = await renderWheel()

    await act(async () => {
      fire(-100, 0)
    })
    await act(async () => {
      fire(-100, 0)
    })
    expect(ctx.get(queuePagerPageAtom)).toBe('history')

    let preventDefault: jest.Mock = jest.fn()
    await act(async () => {
      preventDefault = fire(-40, 0)
    })
    await act(async () => {
      fire(-100, 0)
    })
    await act(async () => {
      fire(-100, 0)
    })

    expect(preventDefault).not.toHaveBeenCalled()
    expect(ctx.get(queuePagerPageAtom)).toBe('history')
    expect(queuePagerProgressSv.value).toBe(1)
    queuePagerProgressSv.value = 0
  })

  test('leaves a content-down wheel on the history page to the list scroll toward older entries', async () => {
    const { ctx, fire } = await renderWheel()
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    let preventDefault: jest.Mock = jest.fn()

    await act(async () => {
      preventDefault = fire(-100, 0)
    })
    await act(async () => {
      fire(-100, 0)
    })

    expect(preventDefault).not.toHaveBeenCalled()
    expect(ctx.get(queuePagerPageAtom)).toBe('history')
    expect(queuePagerProgressSv.value).toBe(1)
    queuePagerProgressSv.value = 0
  })

  test('waits for the history list to settle at its bottom anchor before returning on wheel-down', async () => {
    const { ctx, fire, historyScrollY } = await renderWheel({ historyScrollY: 40 })
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    let scrolled: jest.Mock = jest.fn()

    await act(async () => {
      scrolled = fire(100, 0)
    })

    expect(scrolled).not.toHaveBeenCalled()
    expect(ctx.get(queuePagerPageAtom)).toBe('history')

    historyScrollY.value = 0
    await act(async () => {
      fire(100, 0)
    })
    await act(async () => {
      fire(100, 0)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
  })

  test('resets the accumulator after a switch so momentum cannot chain back to the queue', async () => {
    const { ctx, fire } = await renderWheel({ historyScrollY: 0 })
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1

    await act(async () => {
      fire(100, 0)
    })
    await act(async () => {
      fire(100, 0)
    })
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')

    let preventDefault: jest.Mock = jest.fn()
    await act(async () => {
      preventDefault = fire(100, 0)
    })
    await act(async () => {
      fire(100, 0)
    })

    expect(preventDefault).not.toHaveBeenCalled()
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
  })

  test('ignores a scrolled list and downward wheel scrolling', async () => {
    const scrolled = await renderWheel({ queueScrollY: 40 })
    await act(async () => {
      scrolled.fire(-200, 0)
    })
    expect(scrolled.ctx.get(queuePagerPageAtom)).toBe('queue')

    queuePagerPageAtom(scrolled.ctx, 'queue')
    const atTop = await renderWheel()
    await act(async () => {
      atTop.fire(200, 0)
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
