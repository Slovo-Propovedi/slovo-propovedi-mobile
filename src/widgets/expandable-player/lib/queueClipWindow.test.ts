import { getQueueClipWindow } from './queueClipWindow'

interface ClipInput {
  clipTop: number
  expandProgress: number
  fullScreenHeight: number
  isQueueSurface: boolean
  morphProgress: number
  pageHeight: number
  wide?: boolean
}

const input = (overrides: Partial<ClipInput> = {}): ClipInput => ({
  clipTop: 88,
  expandProgress: 1,
  fullScreenHeight: 800,
  isQueueSurface: true,
  morphProgress: 1,
  pageHeight: 480,
  ...overrides,
})

const INACTIVE = { active: false, bottom: 0, layerOffsetY: 0, top: 0 }

describe('getQueueClipWindow', () => {
  test('clips the queue viewport band only at settled queue rest', () => {
    expect(getQueueClipWindow(input())).toEqual({
      active: true,
      bottom: 800 - 88 - 480,
      layerOffsetY: -88,
      top: 88,
    })
  })

  test('drops the clip for the whole queue-close flight so the layers can land on the fullscreen slots', () => {
    for (const morphProgress of [0.99, 0.7, 0.4, 0.01, 0])
      expect(getQueueClipWindow(input({ morphProgress }))).toEqual(INACTIVE)
  })

  test('drops the clip for the whole queue-open flight so the whole flight stays visible', () => {
    for (const morphProgress of [0, 0.01, 0.4, 0.7, 0.99])
      expect(getQueueClipWindow(input({ morphProgress }))).toEqual(INACTIVE)
  })

  test('never clips when the queue surface is inactive', () => {
    expect(getQueueClipWindow(input({ isQueueSurface: false }))).toEqual(INACTIVE)
  })

  test('never clips while the player is collapsing (expand progress below fullscreen)', () => {
    expect(getQueueClipWindow(input({ expandProgress: 0.999 }))).toEqual(INACTIVE)
    expect(getQueueClipWindow(input({ expandProgress: 0 }))).toEqual(INACTIVE)
  })

  test('keeps the layer offset the exact inverse of the clip top so flipping the clip never shifts pixels', () => {
    const active = getQueueClipWindow(input())

    expect(active.top + active.layerOffsetY).toBe(0)
    expect(INACTIVE.top + INACTIVE.layerOffsetY).toBe(0)
  })

  test('never clips on the wide layout at any morph or expand progress', () => {
    for (const morphProgress of [0, 0.4, 0.99, 1])
      for (const expandProgress of [0.5, 1])
        expect(getQueueClipWindow(input({ expandProgress, morphProgress, wide: true }))).toEqual(
          INACTIVE,
        )
  })

  test('clamps a negative page height instead of overshooting the band', () => {
    expect(getQueueClipWindow(input({ pageHeight: -20 })).bottom).toBe(800 - 88)
  })
})
