import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { openPlayerSheetAction } from 'entities/player'
import { resetQueuePagerToQueue } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'

/**
 * Expand-then-show handlers of the wide mini pill's player menu: the fullscreen
 * sheet must be open before its «Подробнее» overlay or sound sheet is shown.
 * @returns Handlers for the anchored menu's details and sound-settings entries.
 */
export const useMiniPlayerMenuShowActions = () => {
  const ctx = useCtx()
  const openPlayerSheet = useAction(openPlayerSheetAction)
  const [, setShowDetails] = useAtom(showDetailsAtom)
  const [, setShowPlaylist] = useAtom(showPlaylistAtom)
  const [, setShowSoundSettings] = useAtom(showSoundSettingsAtom)

  const handleShowDetails = () => {
    void openPlayerSheet().then(() => {
      resetQueuePagerToQueue(ctx, false)
      setShowPlaylist(false)
      setShowDetails(true)
    })
  }

  const handleShowSoundSettings = () =>
    void openPlayerSheet().then(() => setShowSoundSettings(true))

  return { handleShowDetails, handleShowSoundSettings }
}
