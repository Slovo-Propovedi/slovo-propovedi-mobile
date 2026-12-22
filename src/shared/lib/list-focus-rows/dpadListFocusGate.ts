import { useAction, useAtom } from '@reatom/npm-react'
import { type Ref, useCallback, useRef } from 'react'
import { type FocusEvent, type ViewInstance } from 'react-native'
import { useIsKeyboardFocus } from '../focus-visibility/useIsKeyboardFocus'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'
import { useFocusTarget } from '../list-navigation/focusTargetQueries'
import { useHeaderFocusEscapeTargets } from '../list-navigation/headerFocusEscape'
import { type ListFocusGate } from '../list-navigation/types'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { createDpadRowFocus } from './createDpadRowFocus'
import { type ListFocusKeyTarget } from './dpadFocusBindings'
import { type RowFocusLayout } from './rowFocusLayout'
import { useDpadListPillFallback } from './useDpadListPillFallback'

/**
 * Native D-pad wiring of one list: the row gates the focus engine consumes and
 * the container that owns focus until the list is entered.
 * @param model - Focus model of this list; an empty model offers no entry target.
 * @param rowLayout - Row geometry of the flat ribbon (per-row stop counts).
 * @param enableHeaderFocusEscape - Wire header/action/mini-pill chain routes.
 * @param getElementRef - Stable ref callback of one flat roving stop.
 * @param elementTags - Mounted react tags by flat stop ordinal, for nextFocus.
 * @param onContainerFocus - Called when the unentered wrapper gains real focus.
 * @param enableSheetChain - Wire the sheet's chrome/controls chain routes.
 * @returns The per-row gate factory and the container key target.
 */
export const useDpadListFocusGate = (
  model: ListFocusModel,
  rowLayout: RowFocusLayout,
  enableHeaderFocusEscape: boolean,
  getElementRef: (elementIndex: number) => Ref<ViewInstance>,
  elementTags: ReadonlyMap<number, number>,
  onContainerFocus?: () => void,
  enableSheetChain = false,
) => {
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [elementCount] = useAtom(model.elementCountAtom)
  const [isContainerFocused] = useAtom(model.containerFocusedAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [containerFocusRequest] = useAtom(model.containerFocusRequestAtom)
  const [hasBeenEntered] = useAtom(model.hasBeenEnteredAtom)
  const isKeyboardFocus = useIsKeyboardFocus()
  const enter = useAction(model.enter)
  const setContainerFocused = useAction(model.setContainerFocused)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  const headerEscapeTargets = useHeaderFocusEscapeTargets()
  const pageActionTarget = useFocusTarget('pageAction')
  const pageSearchTarget = useFocusTarget('pageSearch')
  const pageTabsTarget = useFocusTarget('pageTabs')
  const miniPillTarget = useFocusTarget('miniPill')
  useDpadListPillFallback({
    enabled: enableHeaderFocusEscape && !enableSheetChain && isDpadNavigationPlatform(),
    isContainerFocused,
    isEntered,
  })
  const sheetMenuTarget = useFocusTarget('sheetMenu')
  const sheetActionTarget = useFocusTarget('sheetAction')
  const sheetControlsTarget = useFocusTarget('sheetControls')
  const isKeyPressedRef = useRef(false)

  const getRowFocus = useCallback(
    (rowIndex: number): ListFocusGate =>
      createDpadRowFocus({
        elementCount,
        elementsPerRow: rowLayout.getRowStops(rowIndex),
        elementTags,
        focusedIndex,
        focusRequest,
        getElementRef,
        isEntered,
        isKeyboardFocus,
        rowStart: rowLayout.getRowStart(rowIndex),
        trackFocusedOrdinal,
      }),
    [
      elementCount,
      elementTags,
      rowLayout,
      focusRequest,
      focusedIndex,
      getElementRef,
      isEntered,
      isKeyboardFocus,
      trackFocusedOrdinal,
    ],
  )

  const keyTarget: ListFocusKeyTarget = {
    // Empty list: nothing to open, so the container must not hold focus.
    focusable: !isEntered && elementCount > 0,
    focusRestoreRequest: containerFocusRequest,
    hasTVPreferredFocus: hasBeenEntered && !isEntered && elementCount > 0,
    // Vertical chain: Up returns to page action buttons (header otherwise),
    // Down reaches the mini pill — or the sheet's fullscreen controls while
    // the inline queue is open (the pill is not mounted then).
    nextFocusDown: enableSheetChain ? (sheetControlsTarget ?? miniPillTarget) : miniPillTarget,
    nextFocusLeft: enableHeaderFocusEscape ? headerEscapeTargets.left : undefined,
    nextFocusRight: enableHeaderFocusEscape ? headerEscapeTargets.right : undefined,
    // Sheet mode: chrome (menu, then the info-block action) owns Up; when its
    // slots have not registered yet the route stays unset so native spatial
    // search handles the key for that frame instead of escaping to a page/header
    // control (the tour/help button must never be the sheet's direct Up target).
    nextFocusUp: enableSheetChain
      ? (sheetMenuTarget ?? sheetActionTarget)
      : enableHeaderFocusEscape
        ? (pageActionTarget ?? pageTabsTarget ?? pageSearchTarget ?? headerEscapeTargets.up)
        : undefined,
    onBlur: () => setContainerFocused(false),
    onFocus: (_event?: FocusEvent) => {
      if (isEntered) return

      setContainerFocused(true)
      onContainerFocus?.()
    },
    onPressIn: () => {
      isKeyPressedRef.current = true
    },
    onPressOut: () => {
      if (!isKeyPressedRef.current) return

      isKeyPressedRef.current = false
      enter()
    },
    showFocusRing: !isEntered && isContainerFocused && elementCount > 0,
  }

  return { getRowFocus, keyTarget }
}
