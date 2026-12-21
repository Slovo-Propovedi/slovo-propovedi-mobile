import { type ComponentProps } from 'react'
import { ListFocusHintChip, PLAYLIST_TRACK_HINTS } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'

/**
 * Playlist-list hint chip: shares the TV/list chip with the page's top chrome
 * clearance and the web keyboard hints for the list region.
 * @param props - The list focus model.
 * @param props.model - Focus model of the playlist list.
 */
export const PlaylistListHintChip = ({
  model,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
}) => {
  const { topChromeHeight } = useScreenChromePadding()

  return (
    <ListFocusHintChip
      model={model}
      webHints={PLAYLIST_TRACK_HINTS}
      topInset={topChromeHeight + INDENTS.low}
    />
  )
}
