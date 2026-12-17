interface FakeNode {
  attrs: Record<string, string>
  children: FakeNode[]
  closest: (selector: string) => FakeNode | null
  contains: (target: unknown) => boolean
  focus: () => void
  getAttribute: (name: string) => null | string
  getClientRects: () => { length: number }
  hidden?: boolean
  id: string
  parent: FakeNode | null
  querySelectorAll: (selector: string) => FakeNode[]
  style: Record<string, string>
  tabIndex: number
  tag: string
}

interface FakeNodeSpec {
  attrs?: Record<string, string>
  children?: FakeNodeSpec[]
  hidden?: boolean
  id: string
  tag?: string
}

const matchesSimple = (node: FakeNode, selector: string): boolean => {
  const negations = [...selector.matchAll(/:not\(([^)]+)\)/g)].map(match => match[1])
  const base = selector.replace(/:not\([^)]+\)/g, '')
  if (negations.some(negation => matchesSimple(node, negation))) return false
  if (base === '') return true
  const tagMatch = base.match(/^[a-z]+/)
  if (tagMatch && node.tag !== tagMatch[0]) return false
  for (const match of base.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)) {
    const value = node.attrs[match[1]]
    if (match[2] === undefined) {
      if (value === undefined) return false
    } else if (value !== match[2]) return false
  }

  return true
}

const matchesSelector = (node: FakeNode, selector: string): boolean =>
  selector.split(',').some(part => matchesSimple(node, part.trim()))

const walk = (node: FakeNode, visit: (node: FakeNode) => void) => {
  visit(node)
  node.children.forEach(child => walk(child, visit))
}
export const createFakeTabCycleDom = (specs: FakeNodeSpec[]) => {
  let focusedId: null | string = null
  const nodes: FakeNode[] = []
  const focusOrder: string[] = []
  const build = (spec: FakeNodeSpec, parent: FakeNode | null): FakeNode => {
    const children = (spec.children ?? []).map(child => build(child, null))
    const node: FakeNode = {
      attrs: { ...(spec.attrs ?? {}) },
      children: [],
      closest: selector => {
        let current: FakeNode | null = node
        while (current !== null) {
          if (matchesSelector(current, selector)) return current
          current = current.parent
        }

        return null
      },
      contains: target => target === node || children.some(child => child.contains(target)),
      focus: () => {
        focusedId = node.id
        focusOrder.push(node.id)
      },
      getAttribute: name => node.attrs[name] ?? null,
      getClientRects: () => ({ length: node.hidden === true ? 0 : 1 }),
      hidden: spec.hidden,
      id: spec.id,
      parent,
      querySelectorAll: selector => {
        const out: FakeNode[] = []
        children.forEach(child =>
          walk(child, inner => {
            if (matchesSelector(inner, selector)) out.push(inner)
          }),
        )

        return out
      },
      style: {},
      tabIndex: spec.attrs?.tabindex === '-1' ? -1 : 0,
      tag: spec.tag ?? 'div',
    }
    node.children = children
    children.forEach(child => {
      child.parent = node
    })
    nodes.push(node)
    return node
  }

  const root = build({ children: specs, id: 'root' }, null)
  const byId = new Map(nodes.map(node => [node.id, node]))
  root.querySelectorAll = selector => {
    const out: FakeNode[] = []
    specs.forEach(specNode => {
      const node = byId.get(specNode.id)
      if (!node) return
      walk(node, inner => {
        if (matchesSelector(inner, selector)) out.push(inner)
      })
    })
    return out
  }
  root.focus = () => {}
  root.getAttribute = () => null
  root.contains = () => false
  root.closest = () => null

  return {
    focusOrder,
    getActive: () => (focusedId === null ? null : (byId.get(focusedId) ?? null)),
    getNode: (id: string) => {
      const node = byId.get(id)
      if (!node) throw new Error(`missing fake node: ${id}`)
      return node
    },
    root,
  }
}
