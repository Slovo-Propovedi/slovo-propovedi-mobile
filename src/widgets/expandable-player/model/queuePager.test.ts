import {
  getPagerDragProgress,
  getPagerGestureDecision,
  getPagerPullDecision,
  getPagerRestProgress,
  getPagerSwitchTarget,
  getQueuePagerTranslateYPercent,
  isQueuePagerAtTop,
  QUEUE_PAGER_ACTIVATION_OFFSET,
  QUEUE_PAGER_PAGE_SWITCH_THRESHOLD,
  QUEUE_PAGER_SWITCH_VELOCITY,
  QUEUE_PAGER_TOP_EPSILON,
} from './queuePager'
import { accumulateQueueWheelPull } from './queuePagerWheel'

const PAGE_HEIGHT = 500

describe('getQueuePagerTranslateYPercent', () => {
  test('keeps the queue in view at progress 0 and the history at progress 1', () => {
    expect(getQueuePagerTranslateYPercent(0)).toBe('-50%')
    expect(getQueuePagerTranslateYPercent(1)).toBe('0%')
  })

  test('moves the column down with progress so history enters from above', () => {
    expect(getQueuePagerTranslateYPercent(0.5)).toBe('-25%')
    expect(getQueuePagerTranslateYPercent(0.8)).toBe('-10%')
  })

  test('clamps progress into the two-page range', () => {
    expect(getQueuePagerTranslateYPercent(-0.5)).toBe('-50%')
    expect(getQueuePagerTranslateYPercent(1.5)).toBe('0%')
  })
})

describe('getPagerGestureDecision', () => {
  test('waits below the activation offset on the queue page', () => {
    expect(getPagerGestureDecision('queue', 0, QUEUE_PAGER_ACTIVATION_OFFSET - 1)).toBe('wait')
  })

  test('activates a downward pull at the queue top', () => {
    expect(getPagerGestureDecision('queue', 0, QUEUE_PAGER_ACTIVATION_OFFSET)).toBe('activate')
  })

  test('fails an upward queue drag so the list keeps the scroll', () => {
    expect(getPagerGestureDecision('queue', 0, -QUEUE_PAGER_ACTIVATION_OFFSET)).toBe('fail')
  })

  test('treats a near-top queue offset as the anchor so a settling list opens on one pull', () => {
    expect(
      getPagerGestureDecision('queue', QUEUE_PAGER_TOP_EPSILON, QUEUE_PAGER_ACTIVATION_OFFSET),
    ).toBe('activate')
  })

  test('waits on a scrolled queue instead of failing so the same pull can land on the anchor', () => {
    expect(getPagerGestureDecision('queue', 40, 40)).toBe('wait')
    expect(getPagerGestureDecision('queue', 0, 40)).toBe('activate')
  })

  test('fails a scrolled queue pull that turns upward', () => {
    expect(getPagerGestureDecision('queue', 40, -QUEUE_PAGER_ACTIVATION_OFFSET)).toBe('fail')
  })

  test('activates an upward pull at the inverted history bottom anchor', () => {
    expect(getPagerGestureDecision('history', 0, -QUEUE_PAGER_ACTIVATION_OFFSET)).toBe('activate')
    expect(
      getPagerGestureDecision('history', QUEUE_PAGER_TOP_EPSILON, -QUEUE_PAGER_ACTIVATION_OFFSET),
    ).toBe('activate')
  })

  test('waits below the activation offset on the history page', () => {
    expect(getPagerGestureDecision('history', 0, -(QUEUE_PAGER_ACTIVATION_OFFSET - 1))).toBe('wait')
  })

  test('fails any downward drag on the history page to the native list scroll', () => {
    expect(getPagerGestureDecision('history', 0, 1)).toBe('fail')
    expect(getPagerGestureDecision('history', 0, QUEUE_PAGER_PAGE_SWITCH_THRESHOLD)).toBe('fail')
  })

  test('waits on a scrolled history list so the same upward pull can land on the anchor', () => {
    expect(getPagerGestureDecision('history', 40, -40)).toBe('wait')
    expect(getPagerGestureDecision('history', 0, -40)).toBe('activate')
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
    expect(getPagerDragProgress('queue', PAGE_HEIGHT, 50)).toBeCloseTo(0.1)
    expect(getPagerDragProgress('queue', PAGE_HEIGHT, 500)).toBe(1)
  })

  test('follows an upward finger from the history back toward the queue page', () => {
    expect(getPagerDragProgress('history', PAGE_HEIGHT, -50)).toBeCloseTo(0.9)
    expect(getPagerDragProgress('history', PAGE_HEIGHT, 0)).toBe(1)
  })

  test('clamps a downward history drag at the history rest instead of advancing past it', () => {
    expect(getPagerDragProgress('history', PAGE_HEIGHT, 50)).toBe(1)
  })

  test('clamps an unmeasured page to its resting position', () => {
    expect(getPagerDragProgress('queue', 0, 30)).toBe(0)
    expect(getPagerDragProgress('history', 0, -30)).toBe(1)
  })
})

describe('getPagerPullDecision', () => {
  test('switches once the queue pull reaches the threshold', () => {
    expect(getPagerPullDecision('queue', QUEUE_PAGER_PAGE_SWITCH_THRESHOLD, 0)).toBe('switch')
  })

  test('springs back below the threshold on a slow queue pull', () => {
    expect(getPagerPullDecision('queue', QUEUE_PAGER_PAGE_SWITCH_THRESHOLD - 1, 0)).toBe('back')
  })

  test('switches on a fast downward flick below the queue threshold', () => {
    expect(getPagerPullDecision('queue', 10, QUEUE_PAGER_SWITCH_VELOCITY)).toBe('switch')
  })

  test('uses the same threshold on an upward history pull', () => {
    expect(getPagerPullDecision('history', -QUEUE_PAGER_PAGE_SWITCH_THRESHOLD, 0)).toBe('switch')
    expect(getPagerPullDecision('history', -(QUEUE_PAGER_PAGE_SWITCH_THRESHOLD - 1), 0)).toBe(
      'back',
    )
  })

  test('switches on a fast upward flick on the history page and ignores a downward flick', () => {
    expect(getPagerPullDecision('history', -10, -QUEUE_PAGER_SWITCH_VELOCITY)).toBe('switch')
    expect(getPagerPullDecision('history', -10, QUEUE_PAGER_SWITCH_VELOCITY)).toBe('back')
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
  test('caps one pixel-mode notch at half the threshold and switches on the second at the queue top', () => {
    expect(accumulateQueueWheelPull(0, -100, 'queue', 0, 0)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, -100, 'queue', 0, 0)).toEqual({
      accumulated: 0,
      captured: true,
      switched: true,
    })
  })

  test('normalizes line-mode wheel deltas (Firefox 3 lines per notch)', () => {
    expect(accumulateQueueWheelPull(0, -3, 'queue', 0, 1)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, -3, 'queue', 0, 1)).toEqual({
      accumulated: 0,
      captured: true,
      switched: true,
    })
  })

  test('normalizes page-mode wheel deltas and caps every event', () => {
    expect(accumulateQueueWheelPull(0, -1, 'queue', 0, 2)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
  })

  test('mirrors the reveal direction on the history page: wheel-down accumulates at its anchor', () => {
    expect(accumulateQueueWheelPull(0, 100, 'history', 0, 0)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, 100, 'history', 0, 0)).toEqual({
      accumulated: 0,
      captured: true,
      switched: true,
    })
  })

  test('never captures a content-down wheel on the history page so the list scrolls toward older entries', () => {
    expect(accumulateQueueWheelPull(40, -100, 'history', 0, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
  })

  test('leaves a scrolled list to the native wheel in the reveal direction', () => {
    expect(accumulateQueueWheelPull(40, -100, 'queue', 30, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, 100, 'history', 30, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
  })

  test('leaves content-up wheel on the queue page and zero deltas to the list', () => {
    expect(accumulateQueueWheelPull(40, 100, 'queue', 0, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, 0, 'queue', 0, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
    expect(accumulateQueueWheelPull(40, 0, 'history', 0, 0)).toEqual({
      accumulated: 0,
      captured: false,
      switched: false,
    })
  })

  test('counts a near-anchor list offset as the anchor, matching the touch pull tolerance', () => {
    expect(accumulateQueueWheelPull(0, -100, 'queue', QUEUE_PAGER_TOP_EPSILON, 0)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
    expect(accumulateQueueWheelPull(0, 100, 'history', QUEUE_PAGER_TOP_EPSILON, 0)).toEqual({
      accumulated: 40,
      captured: true,
      switched: false,
    })
  })
})
