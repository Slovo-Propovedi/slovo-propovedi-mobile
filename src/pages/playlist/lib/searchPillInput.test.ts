import {
  resolvePullGesturePhase,
  resolveScrollPillAction,
  SEARCH_PILL_COLLAPSE_OFFSET,
} from './searchPillInput'
import {
  getContentPullTranslation,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_PULL_ACTIVATION,
  SEARCH_PILL_REVEAL_THRESHOLD,
} from './searchPillStretch'

describe('resolveScrollPillAction', () => {
  const base = {
    currentPull: 0,
    isPullGestureActive: false,
    isQueryEmpty: true,
    isRevealed: false,
    offsetY: 0,
    velocity: 0,
  }

  test('the pull gesture owns the yield while it is active', () => {
    expect(
      resolveScrollPillAction({
        ...base,
        isPullGestureActive: true,
        offsetY: -40,
        velocity: -800,
      }),
    ).toEqual({ type: 'none' })
  })

  test('yields content only past the deadband and only while moving up', () => {
    expect(resolveScrollPillAction({ ...base, offsetY: -4, velocity: -300 })).toEqual({
      type: 'none',
    })
    expect(resolveScrollPillAction({ ...base, offsetY: -20, velocity: 300 })).toEqual({
      type: 'none',
    })
    expect(resolveScrollPillAction({ ...base, offsetY: -20, velocity: -300 })).toEqual({
      translation: getContentPullTranslation(20),
      type: 'yield',
    })
  })

  test('below the threshold the content yields but the pill is never previewed', () => {
    const action = resolveScrollPillAction({
      ...base,
      offsetY: -SEARCH_PILL_REVEAL_THRESHOLD / 2,
      velocity: -300,
    })

    if (action.type !== 'yield') throw new Error(`expected a yield, got ${action.type}`)
    expect(action.translation).toBeGreaterThan(0)
    expect(action.translation).toBeLessThan(SEARCH_PILL_HEIGHT)
  })

  test('reveals at the threshold', () => {
    expect(
      resolveScrollPillAction({
        ...base,
        offsetY: -SEARCH_PILL_REVEAL_THRESHOLD,
        velocity: -800,
      }),
    ).toEqual({ type: 'reveal' })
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

  test('a released partial yield returns the content once the pull stops', () => {
    expect(
      resolveScrollPillAction({ ...base, currentPull: 18, offsetY: -6, velocity: 400 }),
    ).toEqual({ type: 'collapse' })
  })
})

describe('resolvePullGesturePhase', () => {
  test('fails when the list is not at the top', () => {
    expect(resolvePullGesturePhase({ deltaY: 40, offsetY: 120 })).toBe('fail')
  })

  test('activates on a deliberate downward pull at the top', () => {
    expect(resolvePullGesturePhase({ deltaY: SEARCH_PILL_PULL_ACTIVATION, offsetY: 0 })).toBe(
      'activate',
    )
  })

  test('fails on an upward drag so the list keeps scrolling', () => {
    expect(resolvePullGesturePhase({ deltaY: -SEARCH_PILL_PULL_ACTIVATION, offsetY: 0 })).toBe(
      'fail',
    )
  })

  test('waits inside the slop', () => {
    expect(resolvePullGesturePhase({ deltaY: 2, offsetY: 0 })).toBe('wait')
  })
})
