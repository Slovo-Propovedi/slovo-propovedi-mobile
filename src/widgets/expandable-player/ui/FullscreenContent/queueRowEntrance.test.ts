import {
  getQueueRowEntranceDelay,
  QUEUE_ROW_BASE_DELAY_MS,
  QUEUE_ROW_MAX_STAGGERED_ROWS,
  QUEUE_ROW_STAGGER_MS,
} from './queueRowEntrance'

describe('getQueueRowEntranceDelay', () => {
  test('starts after the base delay so the morph enter pose is visible first', () => {
    expect(getQueueRowEntranceDelay(0)).toBe(QUEUE_ROW_BASE_DELAY_MS)
  })

  test('staggers successive rows by the fixed step', () => {
    expect(getQueueRowEntranceDelay(1)).toBe(QUEUE_ROW_BASE_DELAY_MS + QUEUE_ROW_STAGGER_MS)
    expect(getQueueRowEntranceDelay(3)).toBe(QUEUE_ROW_BASE_DELAY_MS + 3 * QUEUE_ROW_STAGGER_MS)
  })

  test('caps the stagger for rows mounted later while scrolling', () => {
    expect(getQueueRowEntranceDelay(100)).toBe(
      QUEUE_ROW_BASE_DELAY_MS + QUEUE_ROW_MAX_STAGGERED_ROWS * QUEUE_ROW_STAGGER_MS,
    )
  })

  test('treats negative or fractional indices defensively', () => {
    expect(getQueueRowEntranceDelay(-5)).toBe(QUEUE_ROW_BASE_DELAY_MS)
  })
})
