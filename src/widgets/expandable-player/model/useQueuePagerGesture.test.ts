import { act } from '@testing-library/react-native'
import { makeMutable, withSpring, withTiming } from 'react-native-reanimated'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { QUEUE_PAGER_PAGE_SWITCH_THRESHOLD } from './queuePager'
import { queuePagerPageAtom, queuePagerProgressSv } from './queuePagerState'
import { useQueuePagerGesture } from './useQueuePagerGesture'

const PAGE_HEIGHT = 500
const TOUCH_START_Y = 200
const PRIMARY_TOUCH_ID = 1

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

const mockedWithTiming = withTiming as jest.Mock
const mockedWithSpring = withSpring as jest.Mock

const makeStateManager = () => ({ activate: jest.fn(), fail: jest.fn() })

const touchAt = (y: number, id = PRIMARY_TOUCH_ID) => ({
  absoluteY: y,
  id,
  y,
})

const touchDown = (
  callbacks: Record<string, ((...args: unknown[]) => unknown) | undefined>,
  y = TOUCH_START_Y,
  id = PRIMARY_TOUCH_ID,
) => {
  callbacks.onTouchesDown?.({ changedTouches: [touchAt(y, id)] } as never)
}

const moveTo = (
  callbacks: Record<string, ((...args: unknown[]) => unknown) | undefined>,
  y: number,
  options: {
    id?: number
    startY?: number
    stateManager?: { activate: jest.Mock; fail: jest.Mock }
  } = {},
) => {
  const {
    id = PRIMARY_TOUCH_ID,
    startY = TOUCH_START_Y,
    stateManager = makeStateManager(),
  } = options
  callbacks.onBegin?.({ absoluteY: startY } as never)
  touchDown(callbacks, startY, id)
  callbacks.onTouchesMove?.({ allTouches: [touchAt(y, id)] } as never, stateManager as never)

  return stateManager
}

const move = (
  callbacks: Record<string, ((...args: unknown[]) => unknown) | undefined>,
  y: number,
  options: {
    id?: number
    stateManager?: { activate: jest.Mock; fail: jest.Mock }
  } = {},
) => {
  const { id = PRIMARY_TOUCH_ID, stateManager = makeStateManager() } = options
  callbacks.onTouchesMove?.({ allTouches: [touchAt(y, id)] } as never, stateManager as never)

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

  return {
    callbacks: __gestureMock.pan(),
    ctx,
    pageHeight,
    progress: queuePagerProgressSv,
    scrollHistory,
    scrollQueue,
  }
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

  test('activates a downward pull while the queue list still settles within the top tolerance', async () => {
    const { callbacks } = await renderGesture({ queueScrollY: 4 })

    expect(moveTo(callbacks, 240).activate).toHaveBeenCalledTimes(1)
  })

  test('fails upward drags and leaves a scrolled queue to the native list', async () => {
    const upward = await renderGesture()
    expect(moveTo(upward.callbacks, 160).fail).toHaveBeenCalledTimes(1)

    __gestureMock.reset()
    const scrolled = await renderGesture({ queueScrollY: 40 })
    const stateManager = moveTo(scrolled.callbacks, 240)
    expect(stateManager.fail).not.toHaveBeenCalled()
    expect(stateManager.activate).not.toHaveBeenCalled()
  })

  test('activates the same pull once a still-scrolled list reaches the top anchor', async () => {
    const { callbacks, scrollQueue } = await renderGesture({ queueScrollY: 40 })
    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    const waiting = move(callbacks, 240)
    expect(waiting.activate).not.toHaveBeenCalled()
    expect(waiting.fail).not.toHaveBeenCalled()

    scrollQueue.value = 0
    const settled = move(callbacks, 260)
    expect(settled.activate).toHaveBeenCalledTimes(1)
  })

  test('activates an upward pull at the history bottom anchor', async () => {
    const history = await renderGesture({ progress: 1 })
    const stateManager = moveTo(history.callbacks, TOUCH_START_Y - 40)

    expect(stateManager.activate).toHaveBeenCalledTimes(1)
    expect(stateManager.fail).not.toHaveBeenCalled()
  })

  test('fails any downward history drag to the native list scroll', async () => {
    const history = await renderGesture({ progress: 1 })
    const stateManager = moveTo(history.callbacks, TOUCH_START_Y + 40)

    expect(stateManager.fail).toHaveBeenCalledTimes(1)
    expect(stateManager.activate).not.toHaveBeenCalled()
  })

  test('leaves a scrolled history to the list and activates the same upward pull at the anchor', async () => {
    const { callbacks, scrollHistory } = await renderGesture({
      historyScrollY: 40,
      progress: 1,
    })
    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    const waiting = move(callbacks, TOUCH_START_Y - 40)

    expect(waiting.activate).not.toHaveBeenCalled()
    expect(waiting.fail).not.toHaveBeenCalled()

    scrollHistory.value = 0
    const settled = move(callbacks, TOUCH_START_Y - 60)

    expect(settled.activate).toHaveBeenCalledTimes(1)
  })

  test('tracks the primary touch when a second finger joins the pager pull', async () => {
    const { callbacks } = await renderGesture()
    const stateManager = makeStateManager()

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    callbacks.onTouchesMove?.(
      {
        allTouches: [touchAt(160, 2), touchAt(240, PRIMARY_TOUCH_ID)],
      } as never,
      stateManager as never,
    )

    expect(stateManager.activate).toHaveBeenCalledTimes(1)
    expect(stateManager.fail).not.toHaveBeenCalled()
  })

  test('follows the finger from the queue toward the history page', async () => {
    const { callbacks, progress } = await renderGesture()

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    callbacks.onStart?.({})
    move(callbacks, TOUCH_START_Y + 100)
    callbacks.onUpdate?.({ translationY: 0 } as never)

    expect(progress.value).toBeCloseTo(0.2)
  })

  test('follows the finger from the history back toward the queue page', async () => {
    const { callbacks, progress } = await renderGesture({ progress: 1 })

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    callbacks.onStart?.({})
    move(callbacks, TOUCH_START_Y - 100)
    callbacks.onUpdate?.({ translationY: 0 } as never)

    expect(progress.value).toBeCloseTo(0.8)
  })

  test('switches to history on a sufficient pull even after activation resets pan translation', async () => {
    const { callbacks, ctx, progress } = await renderGesture()

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    move(callbacks, TOUCH_START_Y + 20)
    callbacks.onStart?.({})
    move(callbacks, TOUCH_START_Y + QUEUE_PAGER_PAGE_SWITCH_THRESHOLD)
    callbacks.onUpdate?.({ translationY: 0 } as never)
    await act(async () => {
      callbacks.onEnd?.({ translationY: 0, velocityY: 0 } as never)
    })

    expect(progress.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(1, expect.objectContaining({ duration: 250 }))
    expect(ctx.get(queuePagerPageAtom)).toBe('history')
  })

  test('switches back to the queue when history is pulled upward past the threshold', async () => {
    const { callbacks, ctx, progress } = await renderGesture({ progress: 1 })

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    move(callbacks, TOUCH_START_Y - QUEUE_PAGER_PAGE_SWITCH_THRESHOLD)
    callbacks.onStart?.({})
    await act(async () => {
      callbacks.onEnd?.({ translationY: 0, velocityY: 0 } as never)
    })

    expect(progress.value).toBe(0)
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  })

  test('springs back to the history page on a short upward pull', async () => {
    const { callbacks, ctx, progress } = await renderGesture({ progress: 1 })

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    move(callbacks, TOUCH_START_Y - 30)
    callbacks.onStart?.({})
    callbacks.onUpdate?.({ translationY: 0 } as never)
    callbacks.onEnd?.({ translationY: 0, velocityY: 0 } as never)

    expect(progress.value).toBe(1)
    expect(mockedWithSpring).toHaveBeenLastCalledWith(1, expect.any(Object))
    expect(ctx.get(queuePagerPageAtom)).toBe('history')
  })

  test('springs back below the threshold', async () => {
    const { callbacks, ctx, progress } = await renderGesture()

    callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(callbacks)
    callbacks.onStart?.({})
    move(callbacks, TOUCH_START_Y + 30)
    callbacks.onUpdate?.({ translationY: 0 } as never)
    callbacks.onEnd?.({ translationY: 0, velocityY: 0 } as never)

    expect(progress.value).toBe(0)
    expect(mockedWithSpring).toHaveBeenLastCalledWith(0, expect.any(Object))
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  })

  test('springs a cancelled drag back and skips settling a gesture that never activated', async () => {
    const activated = await renderGesture()
    activated.callbacks.onBegin?.({ absoluteY: TOUCH_START_Y } as never)
    touchDown(activated.callbacks)
    activated.callbacks.onStart?.({})
    move(activated.callbacks, TOUCH_START_Y + 40)
    activated.callbacks.onUpdate?.({ translationY: 0 } as never)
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
