import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusHintChip } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'

/**
 * Playlist slider region chip: web-only (the track-list container already owns
 * the TV/list chip) and hidden while the expanded fullscreen player covers the
 * playlist page.
 * @param props - Shared hint chip props with the slider region hints and focus visibility.
 * @param props.model - Track-list focus model (web branch uses only the focus override).
 * @param props.webHints - Slider region hint pairs for the focused target.
 * @param props.webVisible - Whether keyboard focus currently sits in the slider region.
 */
export const PlaylistSliderHintChip = ({
  model,
  webHints,
  webVisible,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
  webHints: ComponentProps<typeof ListFocusHintChip>['webHints']
  webVisible: boolean
}) => {
  const { topChromeHeight } = useScreenChromePadding()
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (Platform.OS !== 'web' || isPlayerExpanded) return null

  return (
    <ListFocusHintChip
      model={model}
      webHints={webHints}
      webVisible={webVisible}
      topInset={topChromeHeight + INDENTS.low}
    />
  )
}
