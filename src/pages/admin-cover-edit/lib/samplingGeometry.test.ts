import {
  containRect,
  pointInRect,
  SAMPLING_BUTTON_GAP,
  SAMPLING_BUTTON_SIZE,
  SAMPLING_ISLAND_WIDTH,
  SAMPLING_MARGIN,
  samplingDodgeDistanceFor,
  samplingIslandRect,
  squareOriginFor,
} from './samplingGeometry'

const SQUARE = 54

describe('containRect', () => {
  test('centers a wide image with letterboxing', () => {
    expect(containRect(400, 400, 2, 1)).toEqual({ height: 200, left: 0, top: 100, width: 400 })
  })

  test('returns an empty rect before layout', () => {
    expect(containRect(0, 400, 2, 1)).toEqual({ height: 0, left: 0, top: 0, width: 0 })
  })
})

describe('squareOriginFor', () => {
  test('places the square above-left of the finger by default', () => {
    expect(squareOriginFor(200, 200, SQUARE, SQUARE, 400, 400)).toEqual({ left: 134, top: 134 })
  })

  test('flips below the finger at the top edge only', () => {
    expect(squareOriginFor(200, 20, SQUARE, SQUARE, 400, 400)).toEqual({ left: 134, top: 32 })
  })

  test('flips right of the finger at the left edge only', () => {
    expect(squareOriginFor(20, 200, SQUARE, SQUARE, 400, 400)).toEqual({ left: 32, top: 134 })
  })

  test('flips both edges independently in the top-left corner', () => {
    expect(squareOriginFor(10, 10, SQUARE, SQUARE, 400, 400)).toEqual({ left: 22, top: 22 })
  })

  test('keeps the above-left square inside the image', () => {
    expect(squareOriginFor(290, 290, SQUARE, SQUARE, 300, 300)).toEqual({ left: 224, top: 224 })
  })

  test('uses the worklet-safe literal default gap of 12 px', () => {
    // Regression: `gap = SQUARE_GAP` referenced a module binding only from the
    // default parameter, which the Reanimated babel plugin does not capture, so
    // the UI thread crashed with `Property 'SQUARE_GAP' doesn't exist`.
    expect(squareOriginFor(200, 200, SQUARE, SQUARE, 400, 400)).toEqual(
      squareOriginFor(200, 200, SQUARE, SQUARE, 400, 400, 12),
    )
  })
})

describe('pointInRect', () => {
  const rect = { height: 40, left: 300, top: 20, width: 40 }

  test('detects a finger over the button', () => {
    expect(pointInRect(320, 40, rect)).toBe(true)
    expect(pointInRect(299, 40, rect)).toBe(false)
    expect(pointInRect(320, 61, rect)).toBe(false)
  })
})

describe('samplingIslandRect', () => {
  test('spans both buttons and sits against the right margin', () => {
    expect(samplingIslandRect(400, 20)).toEqual({
      height: SAMPLING_BUTTON_SIZE,
      left: 400 - SAMPLING_MARGIN - SAMPLING_ISLAND_WIDTH,
      top: 20,
      width: SAMPLING_BUTTON_SIZE * 2 + SAMPLING_BUTTON_GAP,
    })
  })
})

describe('samplingDodgeDistanceFor', () => {
  test('moves the whole two-button island past the left margin', () => {
    expect(samplingDodgeDistanceFor(400)).toBe(400 - 2 * SAMPLING_MARGIN - SAMPLING_ISLAND_WIDTH)
  })

  test('never travels backwards on a tiny screen', () => {
    expect(samplingDodgeDistanceFor(80)).toBe(0)
  })
})
