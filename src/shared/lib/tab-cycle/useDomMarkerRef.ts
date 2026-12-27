import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { markDomAttribute } from './webTabCycle.markers'

/**
 * Callback ref that marks a DOM host with a data attribute on web for the
 * lifetime of the mount (no-op on native and on non-DOM nodes).
 * @param attribute - Data attribute name to set to "true".
 */
export const useDomMarkerRef = (attribute: string) => {
  const nodeRef = useRef<unknown>(null)
  const ref = useCallback((node: unknown) => {
    nodeRef.current = node
  }, [])

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const node = nodeRef.current
    if (node === null) return
    markDomAttribute(node, attribute, true)

    return () => markDomAttribute(node, attribute, false)
  }, [attribute])

  return ref
}
