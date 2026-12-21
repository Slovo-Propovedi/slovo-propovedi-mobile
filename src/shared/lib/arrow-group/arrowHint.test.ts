import { ARROW_HINT_ATTRIBUTE, resolveArrowHintGroup } from './arrowHint'

const groupContainer = (kind: string) => ({
  getAttribute: (name: string) => (name === ARROW_HINT_ATTRIBUTE ? kind : null),
})

const memberOf = (kind: string) => {
  const container = groupContainer(kind)

  return {
    closest: (selector: string) => (selector === `[${ARROW_HINT_ATTRIBUTE}]` ? container : null),
  }
}

describe('resolveArrowHintGroup', () => {
  test('resolves each arrow-driven group kind from its focused member', () => {
    expect(resolveArrowHintGroup(memberOf('pill'))).toBe('pill')
    expect(resolveArrowHintGroup(memberOf('slider'))).toBe('slider')
    expect(resolveArrowHintGroup(memberOf('tabbar'))).toBe('tabbar')
  })

  test('returns null outside an arrow group or for an unknown group', () => {
    expect(resolveArrowHintGroup(null)).toBeNull()
    expect(resolveArrowHintGroup({ closest: () => null })).toBeNull()
    expect(resolveArrowHintGroup(memberOf('other'))).toBeNull()
  })

  test('does not treat the pill island or tab bar container itself as a member', () => {
    for (const kind of ['pill', 'tabbar']) {
      const container = {
        ...groupContainer(kind),
        closest: () => container,
      }
      expect(resolveArrowHintGroup(container)).toBeNull()
    }
  })
})
