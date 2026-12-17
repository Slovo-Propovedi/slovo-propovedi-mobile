import { useCtx } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { focusDomNode } from '../tab-cycle/webTabCycle.dom'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { appendWebFocus, removeWebFocus, type WebFocusSlot } from './webFocusChain'

interface NodeFocusAttachmentOptions {
  isFocused: boolean
  nativeAttach: (node: ViewInstance) => void
  nativeDetach: () => void
  webSlot: WebFocusSlot
}

/**
 * Shared ref lifecycle of a chain control: native D-pad registration on
 * D-pad platforms, a web focus action on web, released when the screen loses
 * focus or the control unmounts.
 * @param options - Platform targets and native registration callbacks.
 * @param options.isFocused - Whether the owning screen is the active route.
 * @param options.nativeAttach - Registers the node with the native chain.
 * @param options.nativeDetach - Releases the native chain registration.
 * @param options.webSlot - Web chain slot the node joins.
 * @returns Callback ref to attach to the control.
 */
export const useNodeFocusAttachment = ({
  isFocused,
  nativeAttach,
  nativeDetach,
  webSlot,
}: NodeFocusAttachmentOptions): ((node: null | ViewInstance) => void) => {
  const modelCtx = useCtx()
  const nodeRef = useRef<null | ViewInstance>(null)
  const isFocusedRef = useRef(isFocused)
  const webIdRef = useRef<null | symbol>(null)
  const hasNativeRef = useRef(false)
  const nativeAttachRef = useRef(nativeAttach)
  const nativeDetachRef = useRef(nativeDetach)
  useEffect(() => {
    nativeAttachRef.current = nativeAttach
    nativeDetachRef.current = nativeDetach
  })

  const detachWeb = useCallback(() => {
    const id = webIdRef.current
    if (id === null) return
    removeWebFocus(modelCtx, webSlot, id)
    webIdRef.current = null
  }, [modelCtx, webSlot])

  const attachWeb = useCallback(
    (node: ViewInstance) => {
      detachWeb()
      const id = Symbol(webSlot)
      webIdRef.current = id
      appendWebFocus(modelCtx, webSlot, id, () => focusDomNode(node))
    },
    [detachWeb, modelCtx, webSlot],
  )

  const detachNative = useCallback(() => {
    if (!hasNativeRef.current) return
    hasNativeRef.current = false
    nativeDetachRef.current()
  }, [])

  const attachNative = useCallback((node: ViewInstance) => {
    if (hasNativeRef.current) return
    hasNativeRef.current = true
    nativeAttachRef.current(node)
  }, [])

  const attach = useCallback(
    (node: null | ViewInstance) => {
      detachNative()
      detachWeb()
      nodeRef.current = node
      if (node === null || !isFocusedRef.current) return
      if (Platform.OS === 'web') {
        attachWeb(node)
        return
      }
      // No native chain off D-pad platforms; web nodes reject findNodeHandle.
      if (!isDpadNavigationPlatform()) return
      attachNative(node)
    },
    [attachNative, attachWeb, detachNative, detachWeb],
  )

  useEffect(() => {
    isFocusedRef.current = isFocused
    const node = nodeRef.current
    if (node === null) return
    if (!isFocused) {
      detachNative()
      detachWeb()
      return
    }
    if (Platform.OS === 'web') {
      if (webIdRef.current === null) attachWeb(node)
      return
    }
    if (!isDpadNavigationPlatform()) return
    attachNative(node)
  }, [attachNative, attachWeb, detachNative, detachWeb, isFocused])

  useEffect(
    () => () => {
      detachNative()
      detachWeb()
    },
    [detachNative, detachWeb],
  )

  return attach
}
