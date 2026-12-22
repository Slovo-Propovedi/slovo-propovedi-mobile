import { useCallback } from 'react'
import { Platform } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'
import { buildWebRowFocus } from './buildWebRowFocus'
import { type RowFocusLayout } from './rowFocusLayout'

/**
 * Picks the per-row focus gate factory of the current platform: the D-pad gate
 * on TV, the web roving gate on web, and the platform default elsewhere.
 * @param params - Platform gates, row geometry and the element binding factories.
 * @param params.getDpadRowFocus - D-pad row gate factory.
 * @param params.getElementBindings - Roving bindings of one flat ordinal.
 * @param params.getElementRef - Stable ref callback of one flat ordinal.
 * @param params.isDpadGated - Whether the D-pad gate is active.
 * @param params.rowLayout - Flat-ribbon row geometry.
 * @returns The row gate factory for a row index.
 */
export const useRowFocusGate = ({
  getDpadRowFocus,
  getElementBindings,
  getElementRef,
  isDpadGated,
  rowLayout,
}: {
  getDpadRowFocus: (rowIndex: number) => ListFocusGate
  getElementBindings: Parameters<typeof buildWebRowFocus>[0]['getElementBindings']
  getElementRef: Parameters<typeof buildWebRowFocus>[0]['getElementRef']
  isDpadGated: boolean
  rowLayout: RowFocusLayout
}) => {
  const getWebRowFocus = useCallback(
    (rowIndex: number): ListFocusGate =>
      buildWebRowFocus({
        elementsPerRow: rowLayout.getRowStops(rowIndex),
        getElementBindings,
        getElementRef,
        rowElementIndex: rowLayout.getRowStart(rowIndex),
      }),
    [getElementBindings, getElementRef, rowLayout],
  )

  return useCallback(
    (rowIndex: number): ListFocusGate | undefined => {
      if (isDpadGated) return getDpadRowFocus(rowIndex)
      // iOS keeps its platform default: no gate object at all.
      if (Platform.OS !== 'web') return undefined

      return getWebRowFocus(rowIndex)
    },
    [getDpadRowFocus, getWebRowFocus, isDpadGated],
  )
}
