import { type RefObject, useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { focusDomNode } from 'shared/lib/tab-cycle/webTabCycle.dom'

interface TabKeyEvent {
  key: string
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
}

const readTabKey = (event: unknown): boolean | null => {
  if (typeof event !== 'object' || event === null) return null
  if (!('key' in event) || !('preventDefault' in event)) return null
  const candidate = event as TabKeyEvent
  if (candidate.key !== 'Tab' || typeof candidate.preventDefault !== 'function') return null

  return candidate.shiftKey === true
}

const focusAndConsume = (event: unknown, node: null | ViewInstance): boolean => {
  if (node === null || focusDomNode(node) === false) return false
  const candidate = event as TabKeyEvent
  candidate.preventDefault()
  candidate.stopPropagation?.()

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
      if (readTabKey(event) !== true) return
      focusAndConsume(event, isSaveEnabled ? saveButtonRef.current : cancelButtonRef.current)
    },
    [isSaveEnabled],
  )

  const cancelKeyDown = useCallback(
    (event: unknown) => {
      if (readTabKey(event) !== false) return
      focusAndConsume(event, isSaveEnabled ? saveButtonRef.current : createButtonRef.current)
    },
    [createButtonRef, isSaveEnabled],
  )

  const saveKeyDown = useCallback(
    (event: unknown) => {
      const isShift = readTabKey(event)
      if (isShift === null) return
      focusAndConsume(event, isShift ? cancelButtonRef.current : createButtonRef.current)
    },
    [createButtonRef],
  )

  return { cancelButtonRef, cancelKeyDown, createKeyDown, saveButtonRef, saveKeyDown }
}
