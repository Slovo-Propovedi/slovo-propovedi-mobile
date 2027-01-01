import { getMenuScrollGateDecision } from './menuScrollGate'

describe('getMenuScrollGateDecision', () => {
  test.each([
    ['top pulling down beyond the edge activates', 0, 200, 10, 'activate'],
    ['top pulling up into the content fails', 0, 200, -10, 'fail'],
    ['scrolled list pulling down fails', 100, 200, 10, 'fail'],
    ['middle pulling down fails', 100, 200, 10, 'fail'],
    ['middle pulling up fails', 100, 200, -10, 'fail'],
    ['bottom pulling up beyond the edge activates', 200, 200, -10, 'activate'],
    ['bottom pulling up when not at the bottom fails', 100, 200, -10, 'fail'],
    ['bottom pulling down fails', 200, 200, 10, 'fail'],
    ['zero translation fails', 100, 200, 0, 'fail'],
  ] as const)('%s', (_name, scrollY, maxScroll, translationY, expected) => {
    expect(getMenuScrollGateDecision({ maxScroll, scrollY, translationY })).toBe(expected)
  })

  test('a non-scrolling range (maxScroll 0) activates both directions', () => {
    expect(getMenuScrollGateDecision({ maxScroll: 0, scrollY: 0, translationY: 5 })).toBe(
      'activate',
    )
    expect(getMenuScrollGateDecision({ maxScroll: 0, scrollY: 0, translationY: -5 })).toBe(
      'activate',
    )
  })
})
