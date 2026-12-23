import { type RefObject, useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { focusDomNode, isRecord } from 'shared/lib/tab-cycle/webTabCycle.dom'

interface TabKeyEvent {
  key: string
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
}

const isTabKeyEvent = (event: unknown): event is TabKeyEvent =>
  isRecord(event) &&
  event.key === 'Tab' &&
  typeof event.preventDefault === 'function' &&
  (event.shiftKey === undefined || typeof event.shiftKey === 'boolean') &&
  (event.stopPropagation === undefined || typeof event.stopPropagation === 'function')

const parseTabKey = (event: unknown): null | TabKeyEvent => (isTabKeyEvent(event) ? event : null)

const focusAndConsume = (event: TabKeyEvent, node: null | ViewInstance): boolean => {
  if (node === null || focusDomNode(node) === false) return false
  event.preventDefault()
  event.stopPropagation?.()

  return true
}

/**
 * Web Tab cycle of the add-to-playlist modal actions and the refs of its two
 * footer buttons. The close X, the list and the rows stay in the natural DOM
 * order: Tab walks Plus → X → rows → Cancel, then the cycle wraps through
 * «Сохранить» only when it is enabled (a disabled Save is skipped) back to Plus;
 * Shift+Tab wraps back from Plus to Save-or-Cancel. Each handler consumes the
 * key only when it actually moved focus.
 * @param params - Cycle inputs.
 * @param params.createButtonRef - Ref of the header plus button (also the modal's initial focus target).
 * @param params.isSaveEnabled - Whether «Сохранить» is enabled (the draft is dirty).
 * @returns Footer refs and Tab handlers of the three actions.
 */
export const useAddToPlaylistActionFocus = ({
  createButtonRef,
  isSaveEnabled,
}: {
  createButtonRef: RefObject<null | ViewInstance>
  isSaveEnabled: boolean
}) => {
  const cancelButtonRef = useRef<null | ViewInstance>(null)
  const saveButtonRef = useRef<null | ViewInstance>(null)

  const createKeyDown = useCallback(
    (event: unknown) => {
      const tabKey = parseTabKey(event)
      if (tabKey === null || tabKey.shiftKey !== true) return
      focusAndConsume(tabKey, isSaveEnabled ? saveButtonRef.current : cancelButtonRef.current)
    },
    [isSaveEnabled],
  )

  const cancelKeyDown = useCallback(
    (event: unknown) => {
      const tabKey = parseTabKey(event)
      if (tabKey === null || tabKey.shiftKey === true) return
      focusAndConsume(tabKey, isSaveEnabled ? saveButtonRef.current : createButtonRef.current)
    },
    [createButtonRef, isSaveEnabled],
  )

  const saveKeyDown = useCallback(
    (event: unknown) => {
      const tabKey = parseTabKey(event)
      if (tabKey === null) return
      const target = tabKey.shiftKey === true ? cancelButtonRef.current : createButtonRef.current
      focusAndConsume(tabKey, target)
    },
    [createButtonRef],
  )

  return { cancelButtonRef, cancelKeyDown, createKeyDown, saveButtonRef, saveKeyDown }
}
