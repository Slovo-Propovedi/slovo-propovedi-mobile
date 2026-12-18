import { type createFakeTabCycleDom } from './fakeTabCycleDom.test-helper'

/**
 * Installs a minimal `document` whose `activeElement` mirrors the fake DOM's
 * focused node, so focus validation sees real browser semantics.
 * @param dom - Fake DOM returned by `createFakeTabCycleDom`.
 * @returns Restore callback removing the stub.
 */
export const installFakeTabCycleDocument = (
  dom: ReturnType<typeof createFakeTabCycleDom>,
): (() => void) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      get activeElement() {
        return dom.getActive()
      },
      getElementById: (id: string) => (id === 'root' ? dom.root : null),
    },
    writable: true,
  })

  return () => {
    if (previous === undefined) Reflect.deleteProperty(globalThis, 'document')
    else Object.defineProperty(globalThis, 'document', previous)
  }
}
