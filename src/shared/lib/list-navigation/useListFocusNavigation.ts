import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { useEffect, useRef, useState } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useIsKeyboardFocus } from '../focus-visibility/useIsKeyboardFocus'
import { isListFocusExcludedEvent } from './containerMarker'
import { createListFocusModel } from './createListFocusModel'
import { handleListFocusKeyDown } from './listFocusKeyDown'
import { type ListFocusElementBindings } from './types'
import { useListFocusContainerMarker } from './useListFocusContainerMarker'
import { useListRegionEntryPublisher } from './useListRegionEntryPublisher'
import { useWebListFocusChain } from './useWebListFocusChain'
import { useWebListTabExit } from './useWebListTabExit'

export const useListFocusNavigation = ({
  elementCount,
  enableHeaderFocusEscape = false,
  enableSheetChain = false,
  nodesRef,
  onFocusedIndexChange,
  rememberEntry = false,
}: {
  /** Flat element count: two roving stops (row + menu) per list row. */
  elementCount: number
  /** Page lists: join the header/categories/action/mini-pill chain on web. */
  enableHeaderFocusEscape?: boolean
  /** Fullscreen sheet lists: join the sheet chrome/controls chain on web. */
  enableSheetChain?: boolean
  /** Mounted roving nodes by flat ordinal (web chain entry adapter). */
  nodesRef?: { current: Map<number, null | ViewInstance> }
  /** Scroll/focus integration point: receives the roved flat ordinal. */
  onFocusedIndexChange?: (elementIndex: number) => void
  /** Web: leave the last focused stop as the entry Tab stop after exit. */
  rememberEntry?: boolean
}) => {
  // One model per mounted list: the element count is synced into the model
  // instead of recreating it, so a paged append never drops the entered state.
  const modelCtx = useCtx()
  const [model] = useState(() => createListFocusModel(elementCount))
  const setElementCount = useAction(model.setElementCount)
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [lastFocused] = useAtom(model.lastFocusedAtom)
  const isKeyboardFocus = useIsKeyboardFocus()
  const enter = useAction(model.enter)
  const exit = useAction(model.exit)
  const moveNext = useAction(model.moveNext)
  const movePrev = useAction(model.movePrev)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  const wasEnteredRef = useRef(false)
  const { containerNodeRef, containerRef } = useListFocusContainerMarker(isEntered)
  useListRegionEntryPublisher({ containerNodeRef, ctx: modelCtx, model, nodesRef })
  const onFocusedIndexChangeRef = useRef(onFocusedIndexChange)
  useEffect(() => {
    onFocusedIndexChangeRef.current = onFocusedIndexChange
  })

  const { focusAbove, focusBelow } = useWebListFocusChain({
    enableHeaderFocusEscape,
    enableSheetChain,
    focusedIndex,
    nodesRef,
  })

  useEffect(() => {
    setElementCount(elementCount)
  }, [elementCount, setElementCount])

  useEffect(() => {
    const wasEntered = wasEnteredRef.current
    wasEnteredRef.current = isEntered
    if (!isEntered) return
    // The entering event already carries real focus (a click or Tab landed on
    // the element), so following it would jump a list entered far down. Only
    // roves inside the entered list scroll and take focus.
    if (!wasEntered) return

    onFocusedIndexChangeRef.current?.(focusedIndex)
  }, [isEntered, focusedIndex])

  const focusAdjacentTab = useWebListTabExit(containerNodeRef)

  const handleContainerKeyDown = (event: unknown) => {
    if (Platform.OS !== 'web' || isListFocusExcludedEvent(event)) return
    // Live state: a key can arrive in the same frame as the row focus commit.
    handleListFocusKeyDown({
      elementCount: modelCtx.get(model.elementCountAtom),
      event,
      exit,
      focusedIndex: modelCtx.get(model.focusedIndexAtom),
      isEntered: modelCtx.get(model.enteredAtom),
      moveNext,
      movePrev,
      onEscapeDown: focusBelow,
      onEscapeUp: focusAbove,
      onTabExit: focusAdjacentTab,
    })
  }

  const entryElementIndex = rememberEntry ? (lastFocused ?? 0) : 0

  const getElementBindings = (elementIndex: number): ListFocusElementBindings => {
    // Outside the list only the entry stop is roving (first or remembered);
    // inside only the roved element is. Tab passes the list in one press.
    const isRoved = isEntered ? focusedIndex === elementIndex : elementIndex === entryElementIndex

    return {
      focused: isEntered && focusedIndex === elementIndex,
      // Focus indicators follow the input modality: the rove stays, but the
      // tint marks keyboard/D-pad navigation only (always on TV, Tab-armed on
      // web, hardware-key-armed on touch platforms), like `:focus-visible`.
      highlighted: isEntered && focusedIndex === elementIndex && isKeyboardFocus,
      // Entry starts the rove on the element that actually gained focus: a
      // mouse click can land on any row, and Tab on the first one.
      onFocus: () => {
        // While entered, a click can move real focus anywhere in the list:
        // re-anchor the rove on it so the highlight and scroll follow suit.
        if (isEntered) trackFocusedOrdinal(elementIndex)
        else enter(elementIndex)
      },
      tabIndex: isRoved ? 0 : -1,
    }
  }

  return {
    containerProps: { onKeyDown: handleContainerKeyDown, ref: containerRef },
    getElementBindings,
    // Native wiring (TV entry, back exit) reads the same model: one state home.
    model,
  }
}
