import {
  isScrollDownPastPillBand,
  resolvePullGesturePhase,
  resolveScrollPillAction,
  SEARCH_PILL_COLLAPSE_OFFSET,
} from './searchPillInput'
import { SEARCH_PILL_PULL_ACTIVATION, SEARCH_PILL_REVEAL_THRESHOLD } from './searchPillStretch'

describe('resolveScrollPillAction', () => {
  const base = {
    isPullGestureActive: false,
    isQueryEmpty: true,
    isRevealed: false,
    offsetY: 0,
    velocity: 0,
  }

  test('the pull gesture owns the decision while it is active', () => {
    expect(
      resolveScrollPillAction({
        ...base,
        isPullGestureActive: true,
        offsetY: -40,
        velocity: -800,
      }),
    ).toEqual({ type: 'none' })
  })

  test('a move below the threshold reveals nothing and moves nothing', () => {
    expect(
      resolveScrollPillAction({
        ...base,
        offsetY: -SEARCH_PILL_REVEAL_THRESHOLD / 2,
        velocity: -300,
      }),
    ).toEqual({ type: 'none' })
    expect(resolveScrollPillAction({ ...base, offsetY: -20, velocity: 300 })).toEqual({
      type: 'none',
    })
  })

  test('never reveals from scroll events, even past the threshold', () => {
    for (const [offsetY, velocity] of [
      [-SEARCH_PILL_REVEAL_THRESHOLD, -800],
      [-SEARCH_PILL_REVEAL_THRESHOLD * 2, -2000],
    ])
      expect(resolveScrollPillAction({ ...base, offsetY, velocity })).toEqual({ type: 'none' })
  })

  test('a revealed pill survives the momentum settle around zero', () => {
    for (const [offsetY, velocity] of [
      [-3, 400],
      [-1, -200],
      [0, 300],
      [-6, -100],
    ])
      expect(resolveScrollPillAction({ ...base, isRevealed: true, offsetY, velocity })).toEqual({
        type: 'none',
      })
  })

  test('a revealed pill collapses only on a genuine downward move past the band', () => {
    expect(
      resolveScrollPillAction({
        ...base,
        isRevealed: true,
        offsetY: SEARCH_PILL_COLLAPSE_OFFSET + 1,
        velocity: 800,
      }),
    ).toEqual({ type: 'collapse' })
    expect(
      resolveScrollPillAction({
        ...base,
        isQueryEmpty: false,
        isRevealed: true,
        offsetY: SEARCH_PILL_COLLAPSE_OFFSET + 1,
        velocity: 800,
      }),
    ).toEqual({ type: 'none' })
  })
})

describe('isScrollDownPastPillBand', () => {
  const base = { isPullGestureActive: false }

  test('is true only for a genuine downward move past the collapse band', () => {
    expect(
      isScrollDownPastPillBand({
        ...base,
        offsetY: SEARCH_PILL_COLLAPSE_OFFSET + 1,
        velocity: 800,
      }),
    ).toBe(true)
  })

  test('ignores the band edge, downward-to-upward moves and the pull gesture', () => {
    expect(
      isScrollDownPastPillBand({
        ...base,
        offsetY: SEARCH_PILL_COLLAPSE_OFFSET,
        velocity: 800,
      }),
    ).toBe(false)
    expect(isScrollDownPastPillBand({ ...base, offsetY: 40, velocity: -800 })).toBe(false)
    expect(
      isScrollDownPastPillBand({
        isPullGestureActive: true,
        offsetY: 40,
        velocity: 800,
      }),
    ).toBe(false)
  })
})

describe('resolvePullGesturePhase', () => {
  const base = { isListEmpty: false }

  test('fails when the list is not at the top', () => {
    expect(resolvePullGesturePhase({ ...base, deltaY: 40, offsetY: 120 })).toBe('fail')
  })

  test('activates on a deliberate downward pull at the top', () => {
    expect(
      resolvePullGesturePhase({ ...base, deltaY: SEARCH_PILL_PULL_ACTIVATION, offsetY: 0 }),
    ).toBe('activate')
  })

  test('fails on an upward drag so the list keeps scrolling', () => {
    expect(
      resolvePullGesturePhase({ ...base, deltaY: -SEARCH_PILL_PULL_ACTIVATION, offsetY: 0 }),
    ).toBe('fail')
  })

  test('waits inside the slop', () => {
    expect(resolvePullGesturePhase({ ...base, deltaY: 2, offsetY: 0 })).toBe('wait')
  })

  test('fails on an empty playlist even for a deliberate downward pull', () => {
    expect(
      resolvePullGesturePhase({
        deltaY: SEARCH_PILL_PULL_ACTIVATION,
        isListEmpty: true,
        offsetY: 0,
      }),
    ).toBe('fail')
  })
})
