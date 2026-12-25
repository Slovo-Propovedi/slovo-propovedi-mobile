import {
  getPagerDragProgress,
  getPagerGestureDecision,
  getPagerPullDecision,
  getPagerRestProgress,
  getPagerSwitchTarget,
  getQueuePagerTranslateY,
  isQueuePagerAtTop,
  QUEUE_PAGER_ACTIVATION_OFFSET,
  QUEUE_PAGER_PAGE_SWITCH_THRESHOLD,
  QUEUE_PAGER_SWITCH_VELOCITY,
  QUEUE_PAGER_TOP_EPSILON,
} from './queuePager'
import { accumulateQueueWheelPull } from './queuePagerWheel'

const PAGE_HEIGHT = 500

describe('getQueuePagerTranslateY', () => {
  test('keeps the queue in view at progress 0 and the history at progress 1', () => {
    expect(getQueuePagerTranslateY(0, PAGE_HEIGHT)).toBe(-PAGE_HEIGHT)
    expect(getQueuePagerTranslateY(1, PAGE_HEIGHT)).toBe(0)
  })

  test('moves the column down with progress so history enters from above', () => {
    expect(getQueuePagerTranslateY(0.5, PAGE_HEIGHT)).toBeCloseTo(-PAGE_HEIGHT / 2)
    expect(getQueuePagerTranslateY(0.8, PAGE_HEIGHT)).toBeCloseTo(-PAGE_HEIGHT * 0.2)
  })

  test('clamps progress into the two-page range', () => {
    expect(getQueuePagerTranslateY(-0.5, PAGE_HEIGHT)).toBe(-PAGE_HEIGHT)
    expect(getQueuePagerTranslateY(1.5, PAGE_HEIGHT)).toBe(0)
  })
})

describe('getPagerGestureDecision', () => {
  test('waits below the activation offset', () => {
    expect(
      getPagerGestureDecision({
        scrollY: 0,
        translationY: QUEUE_PAGER_ACTIVATION_OFFSET - 1,
      }),
    ).toBe('wait')
  })

  test('activates a downward pull at the top of either page', () => {
    expect(
      getPagerGestureDecision({
        scrollY: 0,
        translationY: QUEUE_PAGER_ACTIVATION_OFFSET,
      }),
    ).toBe('activate')
  })

  test('fails an upward drag so the list keeps the scroll', () => {
    expect(
      getPagerGestureDecision({
        scrollY: 0,
        translationY: -QUEUE_PAGER_ACTIVATION_OFFSET,
      }),
    ).toBe('fail')
  })

  test('treats a near-top list offset as the anchor so a settling list opens on one pull', () => {
    expect(
      getPagerGestureDecision({
        scrollY: QUEUE_PAGER_TOP_EPSILON,
        translationY: QUEUE_PAGER_ACTIVATION_OFFSET,
      }),
    ).toBe('activate')
  })

  test('waits on a scrolled list instead of failing so the same pull can land on the anchor', () => {
    expect(
      getPagerGestureDecision({
        scrollY: 40,
        translationY: 40,
      }),
    ).toBe('wait')
    expect(
      getPagerGestureDecision({
        scrollY: 0,
        translationY: 40,
      }),
    ).toBe('activate')
  })

  test('fails a scrolled-list pull that turns upward', () => {
    expect(
      getPagerGestureDecision({
        scrollY: 40,
        translationY: -QUEUE_PAGER_ACTIVATION_OFFSET,
      }),
    ).toBe('fail')
  })
})

describe('isQueuePagerAtTop', () => {
  test('accepts the settle tolerance and rejects a scrolled list', () => {
    expect(isQueuePagerAtTop(0)).toBe(true)
    expect(isQueuePagerAtTop(QUEUE_PAGER_TOP_EPSILON)).toBe(true)
    expect(isQueuePagerAtTop(QUEUE_PAGER_TOP_EPSILON + 0.5)).toBe(false)
  })
})

describe('getPagerDragProgress', () => {
  test('follows the finger from the queue into the history page', () => {
    expect(
      getPagerDragProgress({ page: 'queue', pageHeight: PAGE_HEIGHT, translationY: 50 }),
    ).toBeCloseTo(0.1)
    expect(
      getPagerDragProgress({ page: 'queue', pageHeight: PAGE_HEIGHT, translationY: 500 }),
    ).toBe(1)
  })

  test('follows the finger from the history back to the queue page', () => {
    expect(
      getPagerDragProgress({ page: 'history', pageHeight: PAGE_HEIGHT, translationY: 50 }),
    ).toBeCloseTo(0.9)
    expect(
      getPagerDragProgress({ page: 'history', pageHeight: PAGE_HEIGHT, translationY: 0 }),
    ).toBe(1)
  })

  test('clamps an unmeasured page to its resting position', () => {
    expect(getPagerDragProgress({ page: 'queue', pageHeight: 0, translationY: 30 })).toBe(0)
    expect(getPagerDragProgress({ page: 'history', pageHeight: 0, translationY: 30 })).toBe(1)
  })
})

describe('getPagerPullDecision', () => {
  test('switches once the pull reaches the threshold', () => {
    expect(
      getPagerPullDecision({
        translationY: QUEUE_PAGER_PAGE_SWITCH_THRESHOLD,
        velocityY: 0,
      }),
    ).toBe('switch')
  })

  test('springs back below the threshold on a slow pull', () => {
    expect(
      getPagerPullDecision({
        translationY: QUEUE_PAGER_PAGE_SWITCH_THRESHOLD - 1,
        velocityY: 0,
      }),
    ).toBe('back')
  })

  test('switches on a fast downward flick below the threshold', () => {
    expect(
      getPagerPullDecision({
        translationY: 10,
        velocityY: QUEUE_PAGER_SWITCH_VELOCITY,
      }),
    ).toBe('switch')
  })

  test('uses the same threshold on the history page', () => {
    expect(
      getPagerPullDecision({
        translationY: QUEUE_PAGER_PAGE_SWITCH_THRESHOLD,
        velocityY: 0,
      }),
    ).toBe('switch')
  })
})

describe('pager rest positions', () => {
  test('maps the shown page to its rest progress', () => {
    expect(getPagerRestProgress('queue')).toBe(0)
    expect(getPagerRestProgress('history')).toBe(1)
  })

  test('targets the opposite page on a switch', () => {
    expect(getPagerSwitchTarget('queue')).toBe(1)
    expect(getPagerSwitchTarget('history')).toBe(0)
  })
})

describe('accumulateQueueWheelPull', () => {
  test('caps one pixel-mode notch at half the threshold and switches on the second', () => {
    expect(accumulateQueueWheelPull(0, -100, 0, 0)).toEqual({ accumulated: 40, switched: false })
    expect(accumulateQueueWheelPull(40, -100, 0, 0)).toEqual({ accumulated: 0, switched: true })
  })

  test('normalizes line-mode wheel deltas (Firefox 3 lines per notch)', () => {
    expect(accumulateQueueWheelPull(0, -3, 0, 1)).toEqual({ accumulated: 40, switched: false })
    expect(accumulateQueueWheelPull(40, -3, 0, 1)).toEqual({ accumulated: 0, switched: true })
  })

  test('normalizes page-mode wheel deltas and caps every event', () => {
    expect(accumulateQueueWheelPull(0, -1, 0, 2)).toEqual({ accumulated: 40, switched: false })
  })

  test('ignores a scrolled list and downward wheel scroll', () => {
    expect(accumulateQueueWheelPull(40, -100, 30, 0)).toEqual({ accumulated: 0, switched: false })
    expect(accumulateQueueWheelPull(40, 100, 0, 0)).toEqual({ accumulated: 0, switched: false })
  })

  test('counts a near-top list offset as the top, matching the touch pull tolerance', () => {
    expect(accumulateQueueWheelPull(0, -100, QUEUE_PAGER_TOP_EPSILON, 0)).toEqual({
      accumulated: 40,
      switched: false,
    })
  })
})
