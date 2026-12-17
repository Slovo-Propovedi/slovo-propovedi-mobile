import { type TestInstance } from 'test-renderer'
import { createFakeTabCycleDom } from '../tab-cycle/fakeTabCycleDom.test-helper'

interface ContainerTabDom {
  dom: ReturnType<typeof createFakeTabCycleDom>
  restore: () => void
}

// jest-expo's View mock is a class component that renders the host element:
// React attaches the container callback ref to the class instance, not to the
// host TestInstance returned by tree queries.
const resolveContainerRefNode = (host: TestInstance): unknown => {
  const ownerInstance = host.unstable_fiber?.return?.stateNode

  return ownerInstance ?? host
}

/**
 * Installs a fake DOM for a rendered list container so Tab exit can find the
 * adjacent tabbables before/after it. The container node itself takes the slot
 * between them in document order, matching how RNW mounts the list wrapper.
 * @param containerHost - Host TestInstance of the list container.
 * @returns The fake tab-cycle DOM plus its restore callback.
 */
export const installContainerTabDom = (containerHost: TestInstance): ContainerTabDom => {
  const containerNode = resolveContainerRefNode(containerHost)
  const dom = createFakeTabCycleDom([
    { attrs: { role: 'button' }, id: 'before' },
    { attrs: { role: 'button' }, id: 'after' },
  ])
  const root = {
    querySelectorAll: (selector: string) =>
      selector === '*'
        ? [dom.getNode('before'), containerNode, dom.getNode('after')]
        : dom.root.querySelectorAll(selector),
  }
  const previousDocument = (global as { document?: unknown }).document
  Object.defineProperty(global, 'document', {
    configurable: true,
    value: {
      documentElement: { style: { setProperty: jest.fn() } },
      getElementById: (id: string) => (id === 'root' ? root : null),
    },
    writable: true,
  })

  return {
    dom,
    restore: () => {
      Object.defineProperty(global, 'document', {
        configurable: true,
        value: previousDocument,
        writable: true,
      })
    },
  }
}
