import {
  ARROW_HINT_ATTRIBUTE,
  ARROW_HINT_CONTENT_ATTRIBUTE,
  ARROW_HINT_SCOPE_ATTRIBUTE,
  clearArrowHintGroup,
  markArrowHintContent,
  markArrowHintGroup,
  resolveArrowHintOwner,
  syncArrowHintGroup,
} from './arrowHint'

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

  test('resolves a scoped member root to the canonical group container', () => {
    const island = groupContainer('pill')
    const scope = {
      getAttribute: (name: string) => (name === ARROW_HINT_SCOPE_ATTRIBUTE ? 'pill' : null),
    }
    const member = {
      closest: (selector: string) =>
        selector === `[${ARROW_HINT_ATTRIBUTE}]`
          ? null
          : selector === `[${ARROW_HINT_SCOPE_ATTRIBUTE}]`
            ? scope
            : null,
      ownerDocument: {
        querySelector: (selector: string) =>
          selector === `[${ARROW_HINT_ATTRIBUTE}="pill"]` ? island : null,
      },
    }

    expect(resolveArrowHintOwner(member)).toEqual({ container: island, group: 'pill' })
  })

  test('returns null for a scoped member when the canonical container is absent', () => {
    const scope = {
      getAttribute: (name: string) => (name === ARROW_HINT_SCOPE_ATTRIBUTE ? 'pill' : null),
    }
    const member = {
      closest: (selector: string) =>
        selector === `[${ARROW_HINT_SCOPE_ATTRIBUTE}]` ? scope : null,
      ownerDocument: { querySelector: () => null },
    }

    expect(resolveArrowHintOwner(member)).toBeNull()
  })
})

describe('markArrowHintContent', () => {
  test('marks the inner content node with its group and ignores non-DOM nodes', () => {
    const attributes: Record<string, string> = {}
    const node = {
      setAttribute: (name: string, value: string) => {
        attributes[name] = value
      },
    }

    markArrowHintGroup(node, 'tabbar')
    markArrowHintContent(node, 'tabbar')

    expect(attributes[ARROW_HINT_ATTRIBUTE]).toBe('tabbar')
    expect(attributes[ARROW_HINT_CONTENT_ATTRIBUTE]).toBe('tabbar')
    expect(() => markArrowHintContent(null, 'tabbar')).not.toThrow()
  })
})

describe('syncArrowHintGroup', () => {
  const createNode = () => {
    const attributes: Record<string, string> = {}

    return {
      attributes,
      node: {
        getAttribute: (name: string) => attributes[name] ?? null,
        removeAttribute: (name: string) => {
          delete attributes[name]
        },
        setAttribute: (name: string, value: string) => {
          attributes[name] = value
        },
      },
    }
  }

  test('marks when given a group and clears the attribute on null', () => {
    const { attributes, node } = createNode()

    syncArrowHintGroup(node, 'tabbar')
    expect(attributes[ARROW_HINT_ATTRIBUTE]).toBe('tabbar')

    syncArrowHintGroup(node, null)
    expect(attributes[ARROW_HINT_ATTRIBUTE]).toBeUndefined()
  })

  test('clearArrowHintGroup ignores non-DOM nodes', () => {
    expect(() => clearArrowHintGroup(null)).not.toThrow()
    expect(() => clearArrowHintGroup({})).not.toThrow()
  })
})
