import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { type ListFocusModel } from 'shared/lib/list-navigation'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'

/**
 * Publishes the inline queue's focus model to the player back cascade (hardware
 * and gesture). Closing the playlist view also leaves list focus: the native
 * focus engine can walk out of the list without Back, and a stale entered model
 * would swallow the next Back before the playlist layer.
 * @param model - Focus model of the mounted queue.
 */
export const usePlaylistInlineListFocusLayer = (model: ListFocusModel) => {
  const [, setInlineListFocus] = useAtom(inlineListFocusAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const dismiss = useAction(model.dismiss)

  useEffect(() => {
    setInlineListFocus(model)

    return () => {
      setInlineListFocus(null)
    }
  }, [model, setInlineListFocus])

  useEffect(() => {
    if (showPlaylist) return

    dismiss()
  }, [dismiss, showPlaylist])
}
