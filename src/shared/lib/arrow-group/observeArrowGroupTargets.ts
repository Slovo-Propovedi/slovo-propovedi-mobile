const OBSERVER_OPTIONS: MutationObserverInit = {
  attributeFilter: ['tabindex'],
  attributes: true,
  childList: true,
  subtree: true,
}

/**
 * Re-arms a DOM arrow group whenever a target's tab stops or subtree change.
 * @param targets - Container and member-root nodes to observe.
 * @param onChange - Re-arm callback.
 * @returns Cleanup disconnecting every observer.
 */
export const observeArrowGroupTargets = (
  targets: unknown[],
  onChange: () => void,
): (() => void) => {
  if (typeof MutationObserver !== 'function' || typeof Node === 'undefined') return () => {}
  const observers = targets
    .filter(target => target instanceof Node)
    .map(target => {
      const observer = new MutationObserver(onChange)
      observer.observe(target, OBSERVER_OPTIONS)

      return observer
    })

  return () => observers.forEach(observer => observer.disconnect())
}
