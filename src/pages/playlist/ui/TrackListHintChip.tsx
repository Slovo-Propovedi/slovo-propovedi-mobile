import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusHintChip, PLAYLIST_TRACK_HINTS } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'

/**
 * Playlist track list hint chip: shares the TV/list chip with the track page's
 * top chrome clearance and the web keyboard hints for the list region. Hidden
 * while the expanded fullscreen player covers the playlist page, so the hidden
 * playlist never paints its chip.
 * @param props - The list focus model.
 * @param props.model - Focus model of the track list.
 */
export const TrackListHintChip = ({
  model,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
}) => {
  const { topChromeHeight } = useScreenChromePadding()
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (isPlayerExpanded) return null

  return (
    <ListFocusHintChip
      model={model}
      webHints={PLAYLIST_TRACK_HINTS}
      topInset={topChromeHeight + INDENTS.low}
    />
  )
}
