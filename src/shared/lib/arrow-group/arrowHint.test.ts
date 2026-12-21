import { ARROW_HINT_ATTRIBUTE, resolveArrowHintOwner } from './arrowHint'

const groupContainer = (kind: string) => ({
  getAttribute: (name: string) => (name === ARROW_HINT_ATTRIBUTE ? kind : null),
})

const memberOf = (kind: string) => {
  const container = groupContainer(kind)
  const member = {
    closest: (selector: string) => (selector === `[${ARROW_HINT_ATTRIBUTE}]` ? container : null),
  }

  return { container, member }
}

describe('resolveArrowHintOwner', () => {
  test('resolves each arrow-driven group kind and its container from a focused member', () => {
    const pill = memberOf('pill')
    expect(resolveArrowHintOwner(pill.member)).toEqual({
      container: pill.container,
      group: 'pill',
    })

    const tabbar = memberOf('tabbar')
    expect(resolveArrowHintOwner(tabbar.member)).toEqual({
      container: tabbar.container,
      group: 'tabbar',
    })
  })

  test('ignores sliders: their hint lives in the region chip instead', () => {
    expect(resolveArrowHintOwner(memberOf('slider').member)).toBeNull()
  })

  test('returns null outside an arrow group or for an unknown group', () => {
    expect(resolveArrowHintOwner(null)).toBeNull()
    expect(resolveArrowHintOwner({ closest: () => null })).toBeNull()
    expect(resolveArrowHintOwner(memberOf('other').member)).toBeNull()
  })

  test('does not treat the pill island or tab bar container itself as a member', () => {
    for (const kind of ['pill', 'tabbar']) {
      const container = {
        ...groupContainer(kind),
        closest: () => container,
      }
      expect(resolveArrowHintOwner(container)).toBeNull()
    }
  })
})
