import { useAction } from '@reatom/npm-react'
import { useCallback } from 'react'
import { Keyboard } from 'react-native'
import { submitSearchQuery } from '../model/searchSession'

/**
 * Commits the live query into the page's submitted pose and drops the keyboard.
 * Blur follows the existing `keyboardDidHide` path, so the field keeps its
 * display-swap label without an extra focus write here.
 * @returns The submit handler for the page field and the tour action.
 */
export const useSearchSubmit = () => {
  const submitQuery = useAction(submitSearchQuery)

  return useCallback(() => {
    submitQuery()
    Keyboard.dismiss()
  }, [submitQuery])
}
