import { act, render } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { getSliderContentWidth } from '../slider-layout.lib'
import { getSliderFocusScrollTarget } from './sliderFocusScrollTarget'
import { type GetColumnScrollTarget } from './sliderScroll.types'
import { useWebSliderScroll } from './useWebSliderScroll'

type EventHandler = (event: unknown) => void

interface FakeClickEvent extends FakeEvent {
  preventDefault: jest.Mock
}

interface FakeEvent {
  propagationStopped: boolean
  stopPropagation: jest.Mock
}

interface FakeNode {
  addEventListener: jest.Mock
  dispatch: (type: string, event: FakeEvent) => void
  receivedMoves: () => number
  removeEventListener: jest.Mock
  scrollLeft: number
}

interface FakeTouchEvent extends FakeEvent {
  timeStamp: number
  touches: { clientX: number; clientY: number }[]
}

type FrameCallback = (timestamp: number) => void

const originalRaf = global.requestAnimationFrame
const originalCancelRaf = global.cancelAnimationFrame

// Real slider geometry (small cards on a 400 px viewport): the centre target of
// the leading columns clamps to 0, the middle ones centre, the last stops at the
// maximum scroll offset.
const VIEWPORT_WIDTH = 400
const CARD_WIDTH = 100
const STRIDE = 120
const COLUMN_COUNT = 8
const CONTENT_WIDTH = getSliderContentWidth({
  cardWidth: CARD_WIDTH,
  columnCount: COLUMN_COUNT,
  stride: STRIDE,
})
const MAX_SCROLL_OFFSET = CONTENT_WIDTH - VIEWPORT_WIDTH

const CENTERED_TARGETS = Array.from({ length: COLUMN_COUNT }, (_, columnIndex) =>
  getSliderFocusScrollTarget({
    cardWidth: CARD_WIDTH,
    columnIndex,
    contentWidth: CONTENT_WIDTH,
    stride: STRIDE,
    viewportWidth: VIEWPORT_WIDTH,
  }),
)

const centeredColumnTarget: GetColumnScrollTarget = columnIndex =>
  CENTERED_TARGETS[columnIndex] ?? null

let frames: FrameCallback[] = []

const createFakeNode = (parent?: FakeNode): FakeNode => {
  const listeners: Record<string, EventHandler[]> = {}
  const received: Record<string, number> = {}
  return {
    addEventListener: jest.fn((type: string, handler: EventHandler) => {
      ;(listeners[type] ??= []).push(handler)
    }),
    // Пузырим в предка, если обработчик не остановил распространение: так тест
    // видит, доходит ли touchmove до pull-to-refresh на предке.
    dispatch: (type: string, event: FakeEvent) => {
      received[type] = (received[type] ?? 0) + 1
      listeners[type]?.forEach(handler => handler(event))
      if (!event.propagationStopped) parent?.dispatch(type, event)
    },
    receivedMoves: () => received.touchmove ?? 0,
    removeEventListener: jest.fn((type: string, handler: EventHandler) => {
      const typeListeners = listeners[type]
      if (!typeListeners) return
      const index = typeListeners.indexOf(handler)
      if (index !== -1) typeListeners.splice(index, 1)
    }),
    scrollLeft: 0,
  }
}

const renderSliderScroll = async (
  offsets: number[],
  maxTravelPx: number,
  getColumnScrollTarget: GetColumnScrollTarget = columnIndex => offsets[columnIndex] ?? null,
) => {
  let scroll: null | ReturnType<typeof useWebSliderScroll> = null
  const Harness = () => {
    scroll = useWebSliderScroll(offsets, maxTravelPx, getColumnScrollTarget)
    return null
  }
  await render(<Harness />)
  return () => {
    if (!scroll) throw new Error('hook not captured')
    return scroll
  }
}

const attachNode = async (
  getScroll: () => ReturnType<typeof useWebSliderScroll>,
  node: ReturnType<typeof createFakeNode>,
) => {
  await act(async () => {
    getScroll().scrollRef({ getScrollableNode: () => node })
  })
}

const touch = (clientX: number, clientY: number, timeStamp: number): FakeTouchEvent => {
  const event: FakeTouchEvent = {
    propagationStopped: false,
    stopPropagation: jest.fn(),
    timeStamp,
    touches: [{ clientX, clientY }],
  }
  event.stopPropagation.mockImplementation(() => {
    event.propagationStopped = true
  })
  return event
}

const touchEnd = (timeStamp: number): FakeTouchEvent => ({
  propagationStopped: false,
  stopPropagation: jest.fn(),
  timeStamp,
  touches: [],
})

const click = (): FakeClickEvent => ({
  preventDefault: jest.fn(),
  propagationStopped: false,
  stopPropagation: jest.fn(),
})

const runFrame = (timestamp: number) => {
  const callback = frames.shift()
  if (!callback) throw new Error('no frame scheduled')
  callback(timestamp)
}

const runAllFrames = () => {
  let timestamp = 0
  while (frames.length > 0) {
    timestamp += 16
    runFrame(timestamp)
  }
}

describe('useWebSliderScroll', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.replaceProperty(Platform, 'OS', 'web')
    frames = []
    global.requestAnimationFrame = jest.fn((callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    global.cancelAnimationFrame = jest.fn()
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    global.requestAnimationFrame = originalRaf
    global.cancelAnimationFrame = originalCancelRaf
  })

  test('drags scrollLeft 1:1 while the finger is down', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(180, 0, 16))
    })
    expect(node.scrollLeft).toBe(20)

    await act(async () => {
      node.dispatch('touchmove', touch(150, 0, 32))
    })
    expect(node.scrollLeft).toBe(50)
  })

  test('flings to the nearest snap offset within the travel bound', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200, 300], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(191, 0, 1))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(190, 0, 2))
    })
    expect(node.scrollLeft).toBe(10)

    await act(async () => {
      node.dispatch('touchend', touchEnd(2))
    })
    runAllFrames()

    // Unclamped projection (10 + 1 px/ms * 300) would reach 300.
    expect(node.scrollLeft).toBe(100)
    expect(Math.abs(node.scrollLeft - 10)).toBeLessThanOrEqual(120)
  })

  test('locks to horizontal on a mostly horizontal move and stops ancestor moves', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200, 300], 120)
    const parent = createFakeNode()
    const node = createFakeNode(parent)
    await attachNode(getScroll, node)
    const firstMove = touch(160, 6, 16)
    const secondMove = touch(150, 6, 32)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', firstMove)
    })
    await act(async () => {
      node.dispatch('touchmove', secondMove)
    })
    expect(node.scrollLeft).toBe(50)

    await act(async () => {
      node.dispatch('touchend', touchEnd(32))
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(200)
    expect(firstMove.stopPropagation).toHaveBeenCalledTimes(1)
    expect(secondMove.stopPropagation).toHaveBeenCalledTimes(1)
    expect(parent.receivedMoves()).toBe(0)
  })

  test('locks to vertical and leaves the gesture to the page and pull-to-refresh', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const parent = createFakeNode()
    const node = createFakeNode(parent)
    await attachNode(getScroll, node)
    const firstMove = touch(205, 40, 16)
    const secondMove = touch(210, 80, 32)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', firstMove)
    })
    await act(async () => {
      node.dispatch('touchmove', secondMove)
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(32))
    })

    expect(node.scrollLeft).toBe(0)
    expect(firstMove.stopPropagation).not.toHaveBeenCalled()
    expect(secondMove.stopPropagation).not.toHaveBeenCalled()
    expect(parent.receivedMoves()).toBe(2)
    expect(frames).toHaveLength(0)
  })

  test('does not engage on a sub-threshold move', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    const move = touch(196, 4, 16)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', move)
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(16))
    })

    expect(node.scrollLeft).toBe(0)
    expect(move.stopPropagation).not.toHaveBeenCalled()
    expect(node.addEventListener).not.toHaveBeenCalledWith('click', expect.any(Function), true)
    expect(frames).toHaveLength(0)
  })

  test('swallows the click that closes a horizontal swipe', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    const swipeClick = click()
    const laterClick = click()

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(160, 0, 16))
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(16))
    })
    await act(async () => {
      node.dispatch('click', swipeClick)
    })
    await act(async () => {
      node.dispatch('click', laterClick)
    })

    expect(swipeClick.preventDefault).toHaveBeenCalledTimes(1)
    expect(swipeClick.stopPropagation).toHaveBeenCalledTimes(1)
    expect(laterClick.preventDefault).not.toHaveBeenCalled()
  })

  test('glides to the nearest offset after scroll quiet', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    node.scrollLeft = 60

    await act(async () => {
      getScroll().onScroll?.({ nativeEvent: { contentOffset: { x: 60 } } })
    })
    await act(async () => {
      jest.advanceTimersByTime(160)
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(100)
  })

  test('a new touchstart cancels an in-flight glide', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(150, 0, 16))
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(16))
    })
    runFrame(16)
    const frozen = node.scrollLeft

    await act(async () => {
      node.dispatch('touchstart', touch(300, 0, 32))
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(frozen)
  })

  test('a new touchstart cancels a pending quiet snap', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    node.scrollLeft = 60

    await act(async () => {
      getScroll().onScroll?.({ nativeEvent: { contentOffset: { x: 60 } } })
    })
    await act(async () => {
      jest.advanceTimersByTime(150)
    })
    await act(async () => {
      node.dispatch('touchstart', touch(300, 0, 32))
    })
    await act(async () => {
      jest.advanceTimersByTime(160)
    })

    expect(frames).toHaveLength(0)
    expect(node.scrollLeft).toBe(60)
  })

  test('touchcancel resets the lock and the armed click guard', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    const cancelledClick = click()

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(150, 0, 16))
    })
    expect(node.scrollLeft).toBe(50)

    await act(async () => {
      node.dispatch('touchcancel', touchEnd(16))
    })
    // Отменённый жест не продолжает тянуть слайдер до нового touchstart.
    await act(async () => {
      node.dispatch('touchmove', touch(100, 0, 32))
    })
    expect(node.scrollLeft).toBe(50)

    // Guard прошлого свайпа снят — click после отмены не глотается.
    await act(async () => {
      node.dispatch('click', cancelledClick)
    })
    expect(cancelledClick.preventDefault).not.toHaveBeenCalled()

    // Новый жест стартует с чистого листа — отсчёт от текущего scrollLeft.
    await act(async () => {
      node.dispatch('touchstart', touch(300, 0, 48))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(250, 0, 64))
    })
    expect(node.scrollLeft).toBe(100)
  })

  test('a wheel event cancels an in-flight fling glide', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(191, 0, 1))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(190, 0, 2))
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(2))
    })
    runFrame(16)
    runFrame(100)
    const frozen = node.scrollLeft

    await act(async () => {
      node.dispatch('wheel', touchEnd(100))
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(frozen)
  })

  test('quiet snap does not glide when already within the snap epsilon', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    node.scrollLeft = 100.5

    await act(async () => {
      getScroll().onScroll?.({ nativeEvent: { contentOffset: { x: 100.5 } } })
    })
    await act(async () => {
      jest.advanceTimersByTime(160)
    })

    expect(frames).toHaveLength(0)
    expect(node.scrollLeft).toBe(100.5)
  })

  test('a stale armed click guard is cleared by the next touchstart', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    const tapClick = click()

    await act(async () => {
      node.dispatch('touchstart', touch(200, 0, 0))
    })
    await act(async () => {
      node.dispatch('touchmove', touch(160, 0, 16))
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(16))
    })
    runAllFrames()

    // Следующий тап: guard прошлого свайпа не должен съесть press.
    await act(async () => {
      node.dispatch('touchstart', touch(300, 0, 32))
    })
    await act(async () => {
      node.dispatch('touchend', touchEnd(48))
    })
    await act(async () => {
      node.dispatch('click', tapClick)
    })

    expect(tapClick.preventDefault).not.toHaveBeenCalled()
  })

  test('glides to the focus target of the requested column', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      expect(getScroll().glideToOffset(1)).toBe(true)
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(100)
  })

  test('glides back to an earlier column', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    node.scrollLeft = 200
    await attachNode(getScroll, node)

    await act(async () => {
      expect(getScroll().glideToOffset(1)).toBe(true)
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(100)
  })

  test('glides from a mid-run position to the requested target', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    node.scrollLeft = 40
    await attachNode(getScroll, node)

    await act(async () => {
      getScroll().glideToOffset(2)
    })
    runAllFrames()
    expect(node.scrollLeft).toBe(200)

    node.scrollLeft = 40
    await act(async () => {
      getScroll().glideToOffset(0)
    })
    runAllFrames()
    expect(node.scrollLeft).toBe(0)
  })

  test('does not glide to a column that has no target', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      expect(getScroll().glideToOffset(5)).toBe(false)
    })

    expect(frames).toHaveLength(0)
  })

  test('does not glide while the column geometry is unknown', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120, () => null)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      expect(getScroll().glideToOffset(0)).toBe(false)
    })

    expect(frames).toHaveLength(0)
  })

  test('keeps the leading columns still while their centre is left of the middle', async () => {
    const getScroll = await renderSliderScroll([0], 120, centeredColumnTarget)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      expect(getScroll().glideToOffset(0)).toBe(true)
    })
    await act(async () => {
      expect(getScroll().glideToOffset(1)).toBe(true)
    })

    // Both targets clamp to 0: focus roving inside the leading half must not
    // move the row even a pixel.
    expect(frames).toHaveLength(0)
    expect(node.scrollLeft).toBe(0)
  })

  test('glides to the clamped centre target once focus crosses the middle', async () => {
    const getScroll = await renderSliderScroll([0], 120, centeredColumnTarget)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      getScroll().glideToOffset(2)
    })
    runAllFrames()

    expect(node.scrollLeft).toBeCloseTo(CENTERED_TARGETS[2], 5)
    expect(CENTERED_TARGETS[2]).toBeGreaterThan(0)
  })

  test('clamps the focus target to the maximum scroll offset at the far end', async () => {
    const getScroll = await renderSliderScroll([0], 120, centeredColumnTarget)
    const node = createFakeNode()
    await attachNode(getScroll, node)

    await act(async () => {
      getScroll().glideToOffset(COLUMN_COUNT - 1)
    })
    runAllFrames()

    expect(node.scrollLeft).toBeCloseTo(MAX_SCROLL_OFFSET, 5)
  })

  test('a focus-driven glide cancels the pending quiet snap', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    node.scrollLeft = 60

    await act(async () => {
      getScroll().onScroll?.({ nativeEvent: { contentOffset: { x: 60 } } })
    })
    await act(async () => {
      jest.advanceTimersByTime(100)
    })
    await act(async () => {
      getScroll().glideToOffset(1)
    })
    const scheduledFrames = frames.length

    await act(async () => {
      jest.advanceTimersByTime(200)
    })

    // The cleared debounce schedules no second glide on top of the focus glide.
    expect(frames).toHaveLength(scheduledFrames)
  })

  test('a no-op focus target leaves the pending quiet snap armed', async () => {
    const getScroll = await renderSliderScroll([0, 100, 200], 120, () => 60)
    const node = createFakeNode()
    await attachNode(getScroll, node)
    node.scrollLeft = 60

    await act(async () => {
      getScroll().onScroll?.({ nativeEvent: { contentOffset: { x: 60 } } })
    })
    await act(async () => {
      jest.advanceTimersByTime(100)
    })
    // The target already sits under the current offset: no glide, no cancel.
    await act(async () => {
      expect(getScroll().glideToOffset(0)).toBe(true)
    })
    expect(frames).toHaveLength(0)

    await act(async () => {
      jest.advanceTimersByTime(160)
    })
    runAllFrames()

    expect(node.scrollLeft).toBe(100)
  })
})
