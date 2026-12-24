import { act } from '@testing-library/react-native'
import { makeMutable, withSpring, withTiming } from 'react-native-reanimated'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { QUEUE_PAGER_PAGE_SWITCH_THRESHOLD } from './queuePager'
import { queuePagerPageAtom, queuePagerProgressSv } from './queuePagerState'
import { useQueuePagerGesture } from './useQueuePagerGesture'

const PAGE_HEIGHT = 500

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const mockedWithTiming = withTiming as jest.Mock
const mockedWithSpring = withSpring as jest.Mock

const moveTo = (
  callbacks: Record<string, ((...args: unknown[]) => unknown) | undefined>,
  y: number,
  stateManager = { activate: jest.fn(), fail: jest.fn() },
) => {
  callbacks.onBegin?.({ y: 200 } as never)
  callbacks.onTouchesMove?.({ allTouches: [{ id: 1, y }] } as never, stateManager as never)

  return stateManager
}

const renderGesture = async ({
  historyScrollY = 0,
  progress = 0,
  queueScrollY = 0,
}: {
  historyScrollY?: number
  progress?: number
  queueScrollY?: number
} = {}) => {
  queuePagerProgressSv.value = progress
  const ctx = getSharedTestCtx()
  queuePagerPageAtom(ctx, progress < 0.5 ? 'queue' : 'history')
  const scrollQueue = makeMutable(queueScrollY)
  const scrollHistory = makeMutable(historyScrollY)
  const pageHeight = makeMutable(PAGE_HEIGHT)

  await renderHookWithProviders(() =>
    useQueuePagerGesture({
      historyScrollY: scrollHistory,
      pageHeight,
      queueScrollY: scrollQueue,
    }),
  )

  return { callbacks: __gestureMock.pan(), ctx, pageHeight, progress: queuePagerProgressSv }
}

describe('useQueuePagerGesture', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
    mockedWithSpring.mockClear()
    __gestureMock.reset()
    queuePagerProgressSv.value = 0
    getSharedTestCtx()
  })

  test('activates manually and waits below the activation offset', async () => {
    const { callbacks } = await renderGesture()

    expect(callbacks.manualActivation).toBe(true)
    const stateManager = moveTo(callbacks, 205)

    expect(stateManager.activate).not.toHaveBeenCalled()
    expect(stateManager.fail).not.toHaveBeenCalled()
  })

  test('activates a downward pull at the queue top', async () => {
    const { callbacks } = await renderGesture()
    const stateManager = moveTo(callbacks, 240)

    expect(stateManager.activate).toHaveBeenCalledTimes(1)
  })

  test('fails upward drags and pulls on a scrolled queue so the list scrolls', async () => {
    const upward = await renderGesture()
    expect(moveTo(upward.callbacks, 160).fail).toHaveBeenCalledTimes(1)

    __gestureMock.reset()
    const scrolled = await renderGesture({ queueScrollY: 40 })
    expect(moveTo(scrolled.callbacks, 240).fail).toHaveBeenCalledTimes(1)
  })

  test('activates a downward pull at the history page top and fails when history is scrolled', async () => {
    const history = await renderGesture({ progress: 1 })
    expect(moveTo(history.callbacks, 240).activate).toHaveBeenCalledTimes(1)

    __gestureMock.reset()
    const scrolled = await renderGesture({ historyScrollY: 40, progress: 1 })
    expect(moveTo(scrolled.callbacks, 240).fail).toHaveBeenCalledTimes(1)
  })

  test('tracks the primary touch when a second finger joins the pager pull', async () => {
    const { callbacks } = await renderGesture()
    const stateManager = { activate: jest.fn(), fail: jest.fn() }

    callbacks.onTouchesDown?.({ changedTouches: [{ id: 1, y: 200 }] } as never)
    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onTouchesMove?.(
      {
        allTouches: [
          { id: 2, y: 160 },
          { id: 1, y: 240 },
        ],
      } as never,
      stateManager as never,
    )

    expect(stateManager.activate).toHaveBeenCalledTimes(1)
    expect(stateManager.fail).not.toHaveBeenCalled()
  })

  test('follows the finger from the queue toward the history page', async () => {
    const { callbacks, progress } = await renderGesture()

    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: 100 } as never)

    expect(progress.value).toBeCloseTo(0.2)
  })

  test('follows the finger from the history back toward the queue page', async () => {
    const { callbacks, progress } = await renderGesture({ progress: 1 })

    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: 100 } as never)

    expect(progress.value).toBeCloseTo(0.8)
  })

  test('switches to history when released past the threshold', async () => {
    const { callbacks, ctx, progress } = await renderGesture()

    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onStart?.({})
    await act(async () => {
      callbacks.onEnd?.({ translationY: QUEUE_PAGER_PAGE_SWITCH_THRESHOLD, velocityY: 0 } as never)
    })

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(1, expect.objectContaining({ duration: 250 }))
    expect(ctx.get(queuePagerPageAtom)).toBe('history')
  })

  test('switches back to the queue when history is pulled past the threshold', async () => {
    const { callbacks, ctx, progress } = await renderGesture({ progress: 1 })

    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onStart?.({})
    await act(async () => {
      callbacks.onEnd?.({ translationY: QUEUE_PAGER_PAGE_SWITCH_THRESHOLD, velocityY: 0 } as never)
    })

    expect(progress.value).toBe(0)
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  })

  test('springs back below the threshold', async () => {
    const { callbacks, ctx, progress } = await renderGesture()

    callbacks.onBegin?.({ y: 200 } as never)
    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: 30 } as never)
    callbacks.onEnd?.({ translationY: 30, velocityY: 0 } as never)

    expect(progress.value).toBe(0)
    expect(mockedWithSpring).toHaveBeenLastCalledWith(0, expect.any(Object))
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  })

  test('springs a cancelled drag back and skips settling a gesture that never activated', async () => {
    const activated = await renderGesture()
    activated.callbacks.onBegin?.({ y: 200 } as never)
    activated.callbacks.onStart?.({})
    activated.callbacks.onUpdate?.({ translationY: 40 } as never)
    await act(async () => {
      activated.callbacks.onFinalize?.({}, false)
    })
    expect(activated.progress.value).toBe(0)
    expect(mockedWithSpring).toHaveBeenCalled()

    __gestureMock.reset()
    mockedWithSpring.mockClear()
    const failed = await renderGesture()
    moveTo(failed.callbacks, 160)
    failed.callbacks.onFinalize?.({}, false)
    expect(mockedWithSpring).not.toHaveBeenCalled()
  })
})
